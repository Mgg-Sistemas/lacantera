-- ============================================================================
-- EXPLOTACIÓN › ACARREOS INTERNOS · CONTROL DE PAGOS REALIZADOS (01/12/2026)
--
-- Permite marcar y desmarcar qué viajes aprobados ya fueron pagados (por
-- empresa, camión/máquina, ruta, fecha o lote filtrado), guardando quién lo
-- marcó, cuándo y la referencia/nota del pago.
-- ============================================================================

-- ─────────────────────────────── columnas ───────────────────────────────────

alter table public.acarreos
  add column if not exists pagado          boolean not null default false,
  add column if not exists pagado_en       timestamptz,
  add column if not exists pagado_por      uuid references public.perfiles(id),
  add column if not exists pago_referencia text;

create index if not exists idx_acarreos_pagado_fecha
  on public.acarreos (fecha, transportista, pagado)
  where estado in ('REGISTRADO', 'APROBADO');

-- ─────────────────────────────── vista diaria ───────────────────────────────
-- Se mantienen exactamente las columnas existentes en el mismo orden y se
-- agregan las métricas de pago al final.

create or replace view public.v_acarreos_dia
with (security_invoker = on)
as
 select a.fecha,
    a.vehiculo_id,
    coalesce(v.placa, a.equipo_codigo) as placa,
    coalesce(v.descripcion, a.equipo_nombre) as vehiculo,
    a.transportista,
    a.tramo,
    count(*) filter (where a.estado = any (array['REGISTRADO'::text, 'APROBADO'::text]))::integer as viajes,
    count(*) filter (where a.estado = 'ANULADO'::text)::integer as anulados,
    sum(a.carga_m3) filter (where a.estado = any (array['REGISTRADO'::text, 'APROBADO'::text])) as m3,
    count(*) filter (where a.estado = any (array['REGISTRADO'::text, 'APROBADO'::text]) and a.carga_m3 is null and a.carga is distinct from 'VACIO'::text)::integer as sin_carga,
    case
      when (select private.puede_accion('EXPLOTACION.VER_PAGO_VIAJES'::text))
      then sum(a.precio_usd) filter (where a.estado = any (array['REGISTRADO'::text, 'APROBADO'::text]))
      else null::numeric
    end::numeric(14,2) as monto_usd,
    max(a.chofer) as chofer,
    r.id as ruta_id,
    r.nombre as ruta,
    a.maquina_id,
    count(*) filter (where a.estado = 'POR_APROBAR'::text)::integer as por_aprobar,
    count(*) filter (where a.estado = 'RECHAZADO'::text)::integer as rechazados,
    count(*) filter (where a.estado = any (array['REGISTRADO'::text, 'APROBADO'::text, 'POR_APROBAR'::text]) and a.carga = 'VACIO'::text)::integer as vacios,
    count(*) filter (where a.estado = any (array['REGISTRADO'::text, 'APROBADO'::text, 'POR_APROBAR'::text]) and a.carga = 'PARCIAL'::text)::integer as parciales,
    -- Columnas de control de pagos realizados
    count(*) filter (where a.estado = any (array['REGISTRADO'::text, 'APROBADO'::text]) and a.pagado)::integer as viajes_pagados,
    count(*) filter (where a.estado = any (array['REGISTRADO'::text, 'APROBADO'::text]) and not a.pagado)::integer as viajes_pendientes_pago,
    case
      when (select private.puede_accion('EXPLOTACION.VER_PAGO_VIAJES'::text))
      then coalesce(sum(a.precio_usd) filter (where a.estado = any (array['REGISTRADO'::text, 'APROBADO'::text]) and a.pagado), 0)
      else null::numeric
    end::numeric(14,2) as monto_pagado_usd,
    case
      when (select private.puede_accion('EXPLOTACION.VER_PAGO_VIAJES'::text))
      then coalesce(sum(a.precio_usd) filter (where a.estado = any (array['REGISTRADO'::text, 'APROBADO'::text]) and not a.pagado), 0)
      else null::numeric
    end::numeric(14,2) as monto_pendiente_usd,
    max(a.pagado_en) filter (where a.estado = any (array['REGISTRADO'::text, 'APROBADO'::text]) and a.pagado) as ultimo_pago_en,
    max(a.pago_referencia) filter (where a.estado = any (array['REGISTRADO'::text, 'APROBADO'::text]) and a.pagado) as pago_referencia,
    max(pp.nombre) filter (where a.estado = any (array['REGISTRADO'::text, 'APROBADO'::text]) and a.pagado) as pagado_por_nombre
   from public.acarreos a
     left join public.vehiculos v on v.id = a.vehiculo_id
     left join public.rutas_acarreo r on r.id = a.ruta_id or (a.ruta_id is null and r.tramo_anterior = a.tramo)
     left join public.perfiles pp on pp.id = a.pagado_por
  group by a.fecha, a.vehiculo_id, v.placa, a.equipo_codigo, v.descripcion, a.equipo_nombre, a.transportista, a.tramo, r.id, r.nombre, a.maquina_id;

grant select on public.v_acarreos_dia to authenticated;

-- ─────────────────────────────── RPC marcar/desmarcar ───────────────────────

create or replace function public.marcar_acarreos_pagados(
  p_desde          date,
  p_hasta          date,
  p_pagado         boolean,
  p_transportista  text default null,
  p_vehiculo_id    bigint default null,
  p_maquina_id     bigint default null,
  p_ruta_id        bigint default null,
  p_referencia     text default null
)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_afectados integer := 0;
  v_ref       text := nullif(btrim(coalesce(p_referencia, '')), '');
begin
  perform private.exigir_accion('EXPLOTACION.VER_PAGO_VIAJES');

  if p_desde is null or p_hasta is null or p_desde > p_hasta then
    raise exception 'Indique un rango de fechas válido.' using errcode = '22023';
  end if;

  if coalesce(p_pagado, false) then
    update public.acarreos a
       set pagado          = true,
           pagado_en       = now(),
           pagado_por      = (select auth.uid()),
           pago_referencia = coalesce(v_ref, a.pago_referencia)
     where a.estado in ('REGISTRADO', 'APROBADO')
       and a.fecha between p_desde and p_hasta
       and not a.pagado
       and (p_transportista is null or a.transportista = p_transportista)
       and (p_vehiculo_id is null or a.vehiculo_id = p_vehiculo_id)
       and (p_maquina_id is null or a.maquina_id = p_maquina_id)
       and (
         p_ruta_id is null
         or a.ruta_id = p_ruta_id
         or (
           a.ruta_id is null
           and exists (
             select 1 from public.rutas_acarreo r
              where r.id = p_ruta_id and r.tramo_anterior = a.tramo
           )
         )
       );
  else
    update public.acarreos a
       set pagado          = false,
           pagado_en       = null,
           pagado_por      = null,
           pago_referencia = null
     where a.estado in ('REGISTRADO', 'APROBADO')
       and a.fecha between p_desde and p_hasta
       and a.pagado
       and (p_transportista is null or a.transportista = p_transportista)
       and (p_vehiculo_id is null or a.vehiculo_id = p_vehiculo_id)
       and (p_maquina_id is null or a.maquina_id = p_maquina_id)
       and (
         p_ruta_id is null
         or a.ruta_id = p_ruta_id
         or (
           a.ruta_id is null
           and exists (
             select 1 from public.rutas_acarreo r
              where r.id = p_ruta_id and r.tramo_anterior = a.tramo
           )
         )
       );
  end if;

  get diagnostics v_afectados = row_count;
  return v_afectados;
end;
$$;

revoke all on function public.marcar_acarreos_pagados(date, date, boolean, text, bigint, bigint, bigint, text) from public, anon;
grant execute on function public.marcar_acarreos_pagados(date, date, boolean, text, bigint, bigint, bigint, text) to authenticated;
