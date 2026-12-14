-- ============================================================================
-- CONCILIACIÓN DE PAGOS: CONVERSIÓN AUTOMÁTICA A BOLÍVARES (Bs.) Y ENLACE
-- AUTOMÁTICO DE NOTAS (14/12/2026)
--
-- 1. Corrige `private.nota_cobrada_por_conciliacion(p_nota)`:
--    - Normaliza cada `monto_aplicado` a USD con la tasa efectiva del pago
--      antes de compararlo contra `notas_entrega.total_usd` (evita marcar como
--      cobrada una nota con abonos parciales en Bs.).
--    - Si la nota pendiente por cobrar queda cubierta con pagos en bolívares
--      (`VES`) y no está facturada, actualiza automáticamente la nota a
--      `moneda = 'VES'`, `tasa = 1`, `tasa_usd = tasa_efectiva` y convierte
--      sus renglones/descuento/flete con la tasa BCV del día en que se subió
--      el comprobante (`pagos_bancarios_comprobantes.subido_en` en zona
--      `America/Caracas`, cayendo a `pagos_bancarios.tasa` o la tasa BCV de
--      `pagos_bancarios.fecha` si aún no tiene comprobante).
--    - Guarda respaldo exacto en `private.notas_conversion_conciliacion` para
--      que toda conversión sea idempotente (nunca doble-convierte al subir un
--      nuevo comprobante) y 100 % reversible si el pago se desasocia o anula.
--
-- 2. Triggers completos:
--    - `pagos_bancarios_notas` (insert/update/delete)
--    - `pagos_bancarios` (update de `anulado_en`, `moneda`, `tasa`, `monto`, `fecha`)
--    - `pagos_bancarios_comprobantes` (insert/update/delete)
--
-- 3. Regulariza las notas ya conciliadas en `VES` que quedaron valuadas en USD.
-- ============================================================================

create table if not exists private.notas_conversion_conciliacion (
  nota_id        bigint primary key references public.notas_entrega(id) on delete cascade,
  moneda         char(3) not null,
  tasa           numeric(20,10) not null,
  tasa_usd       numeric(20,10) not null,
  descuento      numeric(20,6) not null,
  flete          numeric(20,6) not null,
  total_usd      numeric(20,6) not null,
  renglones      jsonb not null,
  convertida_en  timestamptz not null default now()
);

comment on table private.notas_conversion_conciliacion is
  'Respaldo original de notas de entrega convertidas automáticamente a VES por conciliación de pagos, para recalcular sin pérdida o revertir si se anula/desasocia el pago.';

-- Tasa efectiva Bs/USD de un pago bancario en VES:
-- 1) Tasa BCV del día en que se subió el comprobante vigente (hora de Caracas).
-- 2) Si no tiene comprobante (o no existe tasa BCV para ese día), `pb.tasa`.
-- 3) Si tampoco tiene `pb.tasa`, tasa BCV de `pb.fecha`.
create or replace function private.tasa_efectiva_pago_bancario(p_pago_id bigint)
returns numeric
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_pago       public.pagos_bancarios;
  v_fecha_comp date;
  v_tasa       numeric;
begin
  select * into v_pago from public.pagos_bancarios where id = p_pago_id;
  if not found or v_pago.moneda <> 'VES' then
    return null;
  end if;

  select max((c.subido_en at time zone 'America/Caracas')::date)
    into v_fecha_comp
    from public.pagos_bancarios_comprobantes c
   where c.pago_id = p_pago_id
     and c.quitado_en is null;

  if v_fecha_comp is not null then
    select t.tasa into v_tasa
      from public.obtener_tasa('USD', 'VES', v_fecha_comp, 'BCV') t;
    if v_tasa is not null and v_tasa > 0 then
      return v_tasa;
    end if;
  end if;

  if v_pago.tasa is not null and v_pago.tasa > 0 then
    return v_pago.tasa;
  end if;

  select t.tasa into v_tasa
    from public.obtener_tasa('USD', 'VES', v_pago.fecha, 'BCV') t;
  return v_tasa;
end;
$$;

-- Restaura una nota a su moneda y precios originales si fue convertida por conciliación.
create or replace function private.revertir_conversion_nota_conciliacion(p_nota bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_orig private.notas_conversion_conciliacion;
  v_r    jsonb;
begin
  select * into v_orig
    from private.notas_conversion_conciliacion
   where nota_id = p_nota
     for update;
  if not found then
    return;
  end if;

  -- Si la nota ya fue facturada, no se altera retrospectivamente.
  if exists (
    select 1 from public.notas_entrega
     where id = p_nota and (factura_id is not null or estado = 'FACTURADA')
  ) then
    return;
  end if;

  update public.notas_entrega
     set moneda    = v_orig.moneda,
         tasa      = v_orig.tasa,
         tasa_usd  = v_orig.tasa_usd,
         descuento = v_orig.descuento,
         flete     = v_orig.flete
   where id = p_nota;

  for v_r in select * from jsonb_array_elements(v_orig.renglones) loop
    update public.nota_entrega_renglones
       set precio_unitario = (v_r ->> 'precio_unitario')::numeric,
           precio_lista    = nullif(v_r ->> 'precio_lista', '')::numeric
     where id = (v_r ->> 'id')::bigint
       and nota_id = p_nota;
  end loop;

  -- Si no tenía renglones, aseguramos consistencia igualmente.
  perform private.recalcular_venta('notas_entrega', 'nota_id', p_nota);

  delete from private.notas_conversion_conciliacion where nota_id = p_nota;
end;
$$;

-- Convierte (o recalcula) una nota a VES usando la tasa efectiva del comprobante/pago.
create or replace function private.convertir_nota_a_bs_por_conciliacion(
  p_nota bigint,
  p_tasa numeric
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nota   public.notas_entrega;
  v_orig   private.notas_conversion_conciliacion;
  v_factor numeric;
  v_r      jsonb;
  v_pu     numeric;
  v_pl     numeric;
begin
  if p_nota is null or p_tasa is null or p_tasa <= 0 then
    return;
  end if;

  select * into v_nota
    from public.notas_entrega
   where id = p_nota
     for update;
  if not found or v_nota.estado in ('ANULADA', 'FACTURADA') or v_nota.factura_id is not null then
    return;
  end if;

  select * into v_orig
    from private.notas_conversion_conciliacion
   where nota_id = p_nota
     for update;

  -- Si nunca se convirtió y ya nació en VES, no se altera.
  if not found and v_nota.moneda = 'VES' then
    return;
  end if;

  -- Si ya está en VES exactamente a la misma tasa, no hace falta reescribir.
  if found and v_nota.moneda = 'VES' and abs(v_nota.tasa_usd - p_tasa) < 0.000001 then
    return;
  end if;

  if not found then
    insert into private.notas_conversion_conciliacion (
      nota_id, moneda, tasa, tasa_usd, descuento, flete, total_usd, renglones
    )
    select v_nota.id,
           v_nota.moneda,
           v_nota.tasa,
           v_nota.tasa_usd,
           v_nota.descuento,
           v_nota.flete,
           v_nota.total_usd,
           coalesce(
             (select jsonb_agg(
                jsonb_build_object(
                  'id', r.id,
                  'precio_unitario', r.precio_unitario,
                  'precio_lista', r.precio_lista,
                  'condicion', r.condicion
                )
              )
              from public.nota_entrega_renglones r
              where r.nota_id = v_nota.id),
             '[]'::jsonb
           )
    returning * into v_orig;
  end if;

  -- Factor exacto desde la moneda original de la nota hasta VES a `p_tasa`.
  -- Para USD: tasa = tasa_usd, así que factor = p_tasa.
  v_factor := (v_orig.tasa / nullif(v_orig.tasa_usd, 0)) * p_tasa;
  if v_factor is null or v_factor <= 0 then
    return;
  end if;

  update public.notas_entrega
     set moneda    = 'VES',
         tasa      = 1,
         tasa_usd  = p_tasa,
         descuento = round(v_orig.descuento * v_factor, 2),
         flete     = round(v_orig.flete * v_factor, 2)
   where id = p_nota;

  for v_r in select * from jsonb_array_elements(v_orig.renglones) loop
    v_pu := round((v_r ->> 'precio_unitario')::numeric * v_factor, 6);
    v_pl := nullif(v_r ->> 'precio_lista', '')::numeric;

    update public.nota_entrega_renglones
       set precio_unitario = v_pu,
           precio_lista    = case
                               when v_pl is null then null
                               when coalesce(v_r ->> 'condicion', '') = 'LISTA' then v_pu
                               else round(v_pl * v_factor, 6)
                             end
     where id = (v_r ->> 'id')::bigint
       and nota_id = p_nota;
  end loop;

  perform private.recalcular_venta('notas_entrega', 'nota_id', p_nota);
end;
$$;

create or replace function private.nota_cobrada_por_conciliacion(p_nota bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_total_usd    numeric;
  v_aplicado_usd numeric;
  v_ultimo       timestamptz;
  v_pago_ves_id  bigint;
  v_tasa_ves     numeric;
begin
  if p_nota is null then
    return;
  end if;

  select coalesce(c.total_usd, n.total_usd)
    into v_total_usd
    from public.notas_entrega n
    left join private.notas_conversion_conciliacion c on c.nota_id = n.id
   where n.id = p_nota and n.pendiente_por_cobrar and n.estado <> 'ANULADA';
  if not found or coalesce(v_total_usd, 0) <= 0 then
    return;
  end if;

  -- Normalizamos cada monto aplicado a USD para comparar en la misma moneda.
  select coalesce(
           sum(
             case
               when pb.moneda = 'USD' then pbn.monto_aplicado
               when pb.moneda = 'VES' then
                 pbn.monto_aplicado / nullif(private.tasa_efectiva_pago_bancario(pb.id), 0)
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
    update public.notas_entrega
       set cobrada_en = coalesce(cobrada_en, v_ultimo, now())
     where id = p_nota and cobrada_en is null;

    -- Si la conciliación incluye un pago en Bs., convertimos automáticamente
    -- la nota a VES usando la tasa del día en que se subió el comprobante.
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
      -- Si cambió a un pago en USD, restauramos su moneda original si estaba convertida.
      perform private.revertir_conversion_nota_conciliacion(p_nota);
    end if;
  else
    -- Solo se deshace lo que la conciliación había puesto: una nota marcada
    -- a mano antes del 10/11/2026 (sin pagos enlazados) no se toca.
    update public.notas_entrega
       set cobrada_en = null
     where id = p_nota and cobrada_en is not null
       and exists (select 1 from public.pagos_bancarios_notas x where x.nota_id = p_nota);

    perform private.revertir_conversion_nota_conciliacion(p_nota);
  end if;
end;
$$;

create or replace function private.trg_conciliacion_cobra_la_nota()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nota    bigint;
  v_pago_id bigint;
begin
  if tg_table_name = 'pagos_bancarios_notas' then
    if tg_op in ('INSERT', 'UPDATE') then
      perform private.nota_cobrada_por_conciliacion(new.nota_id);
    end if;
    if tg_op in ('UPDATE', 'DELETE') and old.nota_id is distinct from coalesce(new.nota_id, -1) then
      perform private.nota_cobrada_por_conciliacion(old.nota_id);
    end if;
  elsif tg_table_name = 'pagos_bancarios' then
    for v_nota in
      select distinct pbn.nota_id
        from public.pagos_bancarios_notas pbn
       where pbn.pago_id = new.id
    loop
      perform private.nota_cobrada_por_conciliacion(v_nota);
    end loop;
  elsif tg_table_name = 'pagos_bancarios_comprobantes' then
    v_pago_id := coalesce(new.pago_id, old.pago_id);
    for v_nota in
      select distinct pbn.nota_id
        from public.pagos_bancarios_notas pbn
       where pbn.pago_id = v_pago_id
         and pbn.quitado_en is null
    loop
      perform private.nota_cobrada_por_conciliacion(v_nota);
    end loop;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_conciliacion_cobra_la_nota on public.pagos_bancarios_notas;
create trigger trg_conciliacion_cobra_la_nota
  after insert or update or delete on public.pagos_bancarios_notas
  for each row execute function private.trg_conciliacion_cobra_la_nota();

drop trigger if exists trg_conciliacion_cobra_la_nota on public.pagos_bancarios;
create trigger trg_conciliacion_cobra_la_nota
  after update of anulado_en, moneda, tasa, monto, fecha on public.pagos_bancarios
  for each row execute function private.trg_conciliacion_cobra_la_nota();

drop trigger if exists trg_conciliacion_cobra_la_nota on public.pagos_bancarios_comprobantes;
create trigger trg_conciliacion_cobra_la_nota
  after insert or update or delete on public.pagos_bancarios_comprobantes
  for each row execute function private.trg_conciliacion_cobra_la_nota();

-- Puesta al día: recalcula las notas pendientes/cobradas que ya tienen enlaces
-- en pagos bancarios para corregir estatus y convertir a Bs. cuando aplique.
do $ponerse_al_dia$
declare
  v_nota bigint;
begin
  for v_nota in
    select distinct n.id
      from public.notas_entrega n
      join public.pagos_bancarios_notas x on x.nota_id = n.id
     where n.pendiente_por_cobrar
       and n.estado <> 'ANULADA'
  loop
    perform private.nota_cobrada_por_conciliacion(v_nota);
  end loop;
end
$ponerse_al_dia$;
