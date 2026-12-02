-- ============================================================================
-- RESPALDO AUTOMÁTICO: RELOJ PROPIO EN LA VÍA PROGRAMADA Y RASTRO DE FALLOS
--
-- 1. `20261006112304` amplió `statement_timeout` únicamente en `public.respaldo_datos()`
--    (descarga manual), dejando `public.respaldo_datos_programado()` sujeta al tope
--    por defecto de PostgREST (~8-10 s). Al crecer la base a 237 tablas y ~60.000
--    filas, el envío automático del 01/12/2026 a las 05:00 se cortó a los 10 s con:
--      `canceling statement due to statement timeout`
--    Se asigna `statement_timeout = '300s'` tanto a `public.respaldo_datos_programado`
--    como a `public.respaldo_datos` y `private.armar_respaldo`.
--
-- 2. En `respaldo-por-correo` (v13), `anotarFalloDeFondo` insertaba en
--    `public.correos_enviados` el código `FALLO_EN_SEGUNDO_PLANO`. Si la restricción
--    `CHECK` de `motivo_fallo` no lo incluía, el `INSERT` en `correos_enviados` se
--    rechazaba en silencio y `respaldo_ultimo_intento()` seguía leyendo el éxito del
--    mes anterior (falso positivo en verde). Se amplía el `CHECK` conservando todos
--    los códigos previos, y se enlaza cualquier fallo huérfano de `SISTEMA` en
--    `auditoria` para que la pantalla muestre el estado real.
-- ============================================================================

-- 1. Reloj amplio (5 minutos) en todas las funciones que arman el volcado SQL
do $timeout$
declare
  r record;
begin
  for r in
    select n.nspname as esquema,
           p.proname as nombre,
           pg_get_function_identity_arguments(p.oid) as args
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
     where (n.nspname = 'public'  and p.proname in ('respaldo_datos', 'respaldo_datos_programado'))
        or (n.nspname = 'private' and p.proname = 'armar_respaldo')
  loop
    execute format(
      'alter function %I.%I(%s) set statement_timeout = %L',
      r.esquema, r.nombre, r.args, '300s'
    );
  end loop;
end
$timeout$;

-- 2. Admitir `FALLO_EN_SEGUNDO_PLANO` en `correos_enviados.motivo_fallo` sin romper
--    ninguno de los motivos existentes, para compatibilidad inmediata con la Edge Function.
do $check_motivo$
declare
  r record;
begin
  for r in
    select con.conname
      from pg_constraint con
      join pg_class rel on rel.oid = con.conrelid
      join pg_namespace nsp on nsp.oid = rel.relnamespace
     where nsp.nspname = 'public'
       and rel.relname = 'correos_enviados'
       and con.contype = 'c'
       and pg_get_constraintdef(con.oid) ilike '%motivo_fallo%'
  loop
    execute format('alter table public.correos_enviados drop constraint %I', r.conname);
  end loop;

  alter table public.correos_enviados
    add constraint correos_enviados_motivo_fallo_check
    check (
      motivo_fallo is null
      or motivo_fallo = any (array[
        'SIN_CONFIGURAR',
        'TOPE_ALCANZADO',
        'RECHAZADO',
        'SIN_DESTINATARIO',
        'ERROR_DE_RED',
        'DESCONOCIDO',
        'FALLO_EN_SEGUNDO_PLANO'
      ])
    );
end
$check_motivo$;

-- 3. Completar la constancia en `correos_enviados` de intentos automáticos fallidos
--    que habían quedado solo en `auditoria` (como el asiento del 01/12/2026 05:00),
--    evitando falsos positivos en `respaldo_ultimo_intento()`.
insert into public.correos_enviados
  (usuario_id, funcion, destinatarios, asunto, auditoria_id, motivo_fallo, enviado_en)
select
  null,
  'respaldo-por-correo-programado',
  0,
  'Respaldo automático de la base',
  a.id,
  'FALLO_EN_SEGUNDO_PLANO',
  a.ocurrido_en
from public.auditoria a
where a.tabla = 'respaldo'
  and a.operacion = 'ACCESO'
  and a.usuario = 'SISTEMA'
  and a.etiqueta like 'El sistema no pudo mandar el respaldo:%'
  and not exists (
    select 1
      from public.correos_enviados ce
     where ce.auditoria_id = a.id
  );
