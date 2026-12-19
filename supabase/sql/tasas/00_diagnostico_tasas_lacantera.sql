-- ============================================================================
-- Diagnóstico previo de Tasas Cambiarias en La Cantera (SOLO LECTURA)
-- Ejecutar ANTES de aplicar 20261219120000_tasas_fin_semana_lunes_y_ajuste_manual.sql
-- ============================================================================

with hoy_ve as (
  select (now() at time zone 'America/Caracas')::date as fecha_ve
)
select jsonb_build_object(
  'fecha_hoy_ve', (select fecha_ve from hoy_ve),
  'ultimas_tasas', (
    select coalesce(jsonb_agg(t order by t.fecha desc, t.id desc), '[]'::jsonb)
    from (
      select id, moneda_origen, moneda_destino, fecha, tasa, fuente, automatica, registrado_en
      from public.tasas_cambio
      order by fecha desc, id desc
      limit 25
    ) t
  ),
  'funciones_tasas', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'esquema', n.nspname,
      'funcion', p.proname,
      'args', pg_get_function_identity_arguments(p.oid)
    ) order by n.nspname, p.proname), '[]'::jsonb)
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname in ('public', 'private')
      and p.proname in (
        'obtener_tasa', 'registrar_tasa', 'corregir_tasa_automatica',
        'ajustar_tasa_manual', 'tomar_tasa_ahora', 'tomar_tasas_del_dia',
        'tomar_tasa_publicada', 'tasas_cambio_inmutables'
      )
  ),
  'cron_jobs', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'jobname', jobname,
      'schedule', schedule,
      'active', active,
      'command', command
    )), '[]'::jsonb)
    from cron.job
    where jobname ilike '%tasa%'
  )
) as diagnostico_tasas;
