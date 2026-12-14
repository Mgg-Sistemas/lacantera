-- ============================================================================
-- FIX CONCILIACIÓN DE PAGOS: COBERTURA CON TASA DEL PAGO + CONVERSIÓN A Bs.
-- CON TASA DEL COMPROBANTE (14/12/2026)
--
-- Corrige dos casos detectados en producción (ej. REF 17958958 · GRUPO CARIBE MAR):
-- 1) `monto_aplicado` en `pagos_bancarios_notas` fue calculado a la tasa del
--    pago (`pb.tasa`, ej. 931,3725). Al validarse la cobertura contra
--    `total_usd` dividiendo entre la tasa BCV del día en que se subió el
--    comprobante (más alta, ej. 12/12/2026), el resultado en USD quedaba
--    ligeramente por debajo de `total_usd` y la nota no pasaba a cobrada ni
--    se convertía a `VES`.
--    → La cobertura (`v_aplicado_usd`) se valida con la tasa del propio pago
--      (`coalesce(pb.tasa, pb.monto / nullif(pb.monto_usd, 0), tasa_efectiva)`),
--      y la conversión de la nota a `VES` usa la tasa BCV del día del comprobante.
-- 2) Incluye también notas despachadas enlazadas a pagos en `VES` aunque no
--    tuvieran `pendiente_por_cobrar = true` (solo toca `cobrada_en` cuando
--    `pendiente_por_cobrar = true`).
-- ============================================================================

create or replace function private.nota_cobrada_por_conciliacion(p_nota bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pendiente    boolean;
  v_total_usd    numeric;
  v_aplicado_usd numeric;
  v_ultimo       timestamptz;
  v_pago_ves_id  bigint;
  v_tasa_ves     numeric;
begin
  if p_nota is null then
    return;
  end if;

  select n.pendiente_por_cobrar, coalesce(c.total_usd, n.total_usd)
    into v_pendiente, v_total_usd
    from public.notas_entrega n
    left join private.notas_conversion_conciliacion c on c.nota_id = n.id
   where n.id = p_nota
     and n.estado <> 'ANULADA';
  if not found or coalesce(v_total_usd, 0) <= 0 then
    return;
  end if;

  -- Normalizamos cada monto aplicado a USD usando la tasa con la que se registró
  -- el pago bancario (o su equivalencia monto/monto_usd) para no falsar la
  -- cobertura cuando el comprobante se sube días después a otra tasa BCV.
  select coalesce(
           sum(
             case
               when pb.moneda = 'USD' then pbn.monto_aplicado
               when pb.moneda = 'VES' then
                 pbn.monto_aplicado / nullif(
                   coalesce(
                     pb.tasa,
                     pb.monto / nullif(pb.monto_usd, 0),
                     private.tasa_efectiva_pago_bancario(pb.id)
                   ),
                   0
                 )
               else
                 pbn.monto_aplicado * pb.monto_usd / nullif(pb.monto, 0)
             end
           ),
           0
         ),
         max(pbn.asociado_en)
    into v_aplicado_usd, v_ultimo
    from public.pagos_bancarios_notas pbn
    join public.pagos_bancarios pb on pb.id = pbn.pago_id
   where pbn.nota_id = p_nota
     and pbn.quitado_en is null
     and pb.anulado_en is null;

  if v_aplicado_usd >= v_total_usd - 0.05 then
    if v_pendiente then
      update public.notas_entrega
         set cobrada_en = coalesce(cobrada_en, v_ultimo, now())
       where id = p_nota and cobrada_en is null;
    end if;

    -- Si la conciliación incluye un pago en Bs., convertimos automáticamente
    -- la nota a VES usando la tasa BCV del día en que se subió el comprobante.
    select pb.id
      into v_pago_ves_id
      from public.pagos_bancarios_notas pbn
      join public.pagos_bancarios pb on pb.id = pbn.pago_id
     where pbn.nota_id = p_nota
       and pbn.quitado_en is null
       and pb.anulado_en is null
       and pb.moneda = 'VES'
     order by pbn.asociado_en desc, pb.id desc
     limit 1;

    if v_pago_ves_id is not null then
      v_tasa_ves := private.tasa_efectiva_pago_bancario(v_pago_ves_id);
      if v_tasa_ves is not null and v_tasa_ves > 0 then
        perform private.convertir_nota_a_bs_por_conciliacion(p_nota, v_tasa_ves);
      end if;
    else
      perform private.revertir_conversion_nota_conciliacion(p_nota);
    end if;
  else
    if v_pendiente then
      -- Solo se deshace lo que la conciliación había puesto: una nota marcada
      -- a mano antes del 10/11/2026 (sin pagos enlazados) no se toca.
      update public.notas_entrega
         set cobrada_en = null
       where id = p_nota and cobrada_en is not null
         and exists (select 1 from public.pagos_bancarios_notas x where x.nota_id = p_nota);
    end if;

    perform private.revertir_conversion_nota_conciliacion(p_nota);
  end if;
end;
$$;

-- Regulariza todas las notas no anuladas con enlaces en pagos bancarios.
do $ponerse_al_dia$
declare
  v_nota bigint;
begin
  for v_nota in
    select distinct n.id
      from public.notas_entrega n
      join public.pagos_bancarios_notas x on x.nota_id = n.id
     where n.estado <> 'ANULADA'
  loop
    perform private.nota_cobrada_por_conciliacion(v_nota);
  end loop;
end
$ponerse_al_dia$;
