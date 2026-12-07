/*
  DEPOSITOS Y CONTAINERS (07/12/2026)

  En La Cantera, el inventario y los depósitos siguen el modelo de Golden Touch
  (depósitos independientes navegables desde Inventario, con su propio stock,
  movimientos, traslados y vista de teléfono), pero con una figura propia de
  esta operación: CONTAINER.

  Regla de negocio obligatoria:
  - Un `CONTAINER` es un tipo válido en `public.almacenes` (`tipo = 'CONTAINER'`).
  - Lleva su propio catálogo/existencias, entradas, salidas, conteos y traslados
    igual que cualquier depósito (`v_existencias` sigue mostrando todo lo que
    hay dentro del container).
  - Su código automático usa el prefijo `CNT` (`CNT-0001`, `CNT-0002`, ...).
  - Los `CONTAINER` NO suman al valor en dólares ($) del inventario general:
      * `v_existencias_totales` excluye movimientos de almacenes `CONTAINER`.
      * `v_inventario_por_dueno` excluye almacenes `CONTAINER`.
      * `v_panel_resumen` excluye almacenes `CONTAINER` de `inventario_usd`,
        `inventario_ajeno_usd`, `inventario_total_usd` y `articulos_bajo_minimo`.

  Idempotente: puede ejecutarse más de una vez sin error.
*/

-- ---------------------------------------------------------------------------
-- 1. Tipo CONTAINER en public.almacenes
-- ---------------------------------------------------------------------------
alter table public.almacenes drop constraint if exists almacenes_tipo_check;
alter table public.almacenes
  add constraint almacenes_tipo_check
  check (tipo in ('PATIO', 'ALMACEN', 'TALLER', 'COMBUSTIBLE', 'TRANSITO', 'PATIO_MAQUINAS', 'CONTAINER'));

comment on column public.almacenes.tipo is
  'PATIO patio de material · ALMACEN · TALLER · COMBUSTIBLE tanque · TRANSITO · PATIO_MAQUINAS no guarda material · CONTAINER deposito independiente cuyo valor en $ no suma al inventario general.';

-- ---------------------------------------------------------------------------
-- 2. Prefijo automático CNT para CONTAINER
-- ---------------------------------------------------------------------------
create or replace function private.prefijo_de_tipo_de_almacen(p_tipo text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case upper(coalesce(p_tipo, ''))
           when 'ALMACEN'        then 'ALM'
           when 'PATIO'          then 'PAT'
           when 'TALLER'         then 'TAL'
           when 'COMBUSTIBLE'    then 'CMB'
           when 'TRANSITO'       then 'TRA'
           when 'PATIO_MAQUINAS' then 'PAM'
           when 'CONTAINER'      then 'CNT'
           else left(regexp_replace(upper(coalesce(p_tipo, 'ALM')), '[^A-Z]', '', 'g') || 'ALM', 3)
         end;
$$;

-- ---------------------------------------------------------------------------
-- 3. guardar_almacen acepta CONTAINER
-- ---------------------------------------------------------------------------
do $puerta$
declare
  v_def text;
begin
  select pg_get_functiondef(p.oid) into v_def
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname = 'guardar_almacen';

  if position('''CONTAINER''' in v_def) > 0 then
    raise notice 'guardar_almacen ya acepta CONTAINER.';
    return;
  end if;

  v_def := replace(
    v_def,
    'if p_tipo not in (''PATIO'', ''ALMACEN'', ''TALLER'', ''COMBUSTIBLE'', ''TRANSITO'', ''PATIO_MAQUINAS'') then',
    'if p_tipo not in (''PATIO'', ''ALMACEN'', ''TALLER'', ''COMBUSTIBLE'', ''TRANSITO'', ''PATIO_MAQUINAS'', ''CONTAINER'') then'
  );

  if position('''CONTAINER''' in v_def) = 0 then
    raise exception 'El anclaje de guardar_almacen no encajo: no se toca nada.';
  end if;

  execute v_def;
  raise notice 'guardar_almacen ahora acepta CONTAINER.';
end $puerta$;

-- ---------------------------------------------------------------------------
-- 4. v_inventario_por_dueno: excluye CONTAINER del valor general
-- ---------------------------------------------------------------------------
create or replace view public.v_inventario_por_dueno with (security_invoker = on) as
  select pr.codigo                                as propietario,
         pr.nombre,
         pr.es_la_casa,
         pr.orden,
         count(distinct x.articulo_id)::integer   as articulos,
         coalesce(sum(x.valor_usd), 0::numeric)   as valor_usd,
         count(distinct x.almacen_id)::integer    as almacenes
    from public.propietarios pr
    left join public.almacenes al
           on al.propietario = pr.codigo
          and al.activo
          and al.tipo <> 'CONTAINER'
    left join public.v_existencias x
           on x.almacen_id = al.id and x.existencia > 0
   where pr.activo
   group by pr.codigo, pr.nombre, pr.es_la_casa, pr.orden;

comment on view public.v_inventario_por_dueno is
  'Cuanto vale el inventario general de cada dueno (excluyendo almacenes de tipo CONTAINER, que no suman al valor $ del inventario general).';

grant select on public.v_inventario_por_dueno to authenticated;

-- ---------------------------------------------------------------------------
-- 5. v_existencias_totales: excluye CONTAINER del total general
-- ---------------------------------------------------------------------------
do $totales$
declare
  v_def text;
begin
  select pg_get_viewdef('public.v_existencias_totales'::regclass, true) into v_def;

  if position('''CONTAINER''' in v_def) > 0 then
    raise notice 'v_existencias_totales ya excluye CONTAINER.';
    return;
  end if;

  v_def := replace(
    v_def,
    E'  GROUP BY art.id,',
    E'  WHERE COALESCE(alm.tipo, ''''::text) <> ''CONTAINER''::text\n  GROUP BY art.id,'
  );

  if position('''CONTAINER''' in v_def) = 0 then
    raise exception 'El anclaje de v_existencias_totales no encajo: no se toca la vista.';
  end if;

  execute 'create or replace view public.v_existencias_totales with (security_invoker = on) as ' || v_def;
  raise notice 'v_existencias_totales ahora excluye CONTAINER.';
end $totales$;

grant select on public.v_existencias_totales to authenticated;

-- ---------------------------------------------------------------------------
-- 6. v_panel_resumen: excluye CONTAINER de los montos $ del inventario general
-- ---------------------------------------------------------------------------
do $panel$
declare
  v_def text;
begin
  select pg_get_viewdef('public.v_panel_resumen'::regclass, true) into v_def;

  if position('''CONTAINER''' in v_def) > 0 then
    raise notice 'v_panel_resumen ya excluye CONTAINER.';
    return;
  end if;

  -- inventario_usd (propio)
  v_def := regexp_replace(
    v_def,
    'WHERE pr\.es_la_casa\)\s+AS inventario_usd',
    'WHERE pr.es_la_casa AND al.tipo <> ''CONTAINER''::text) AS inventario_usd',
    'g'
  );

  -- articulos_bajo_minimo (propio general)
  v_def := regexp_replace(
    v_def,
    'WHERE pr\.es_la_casa\s+AND x\.stock_minimo > 0::numeric',
    'WHERE pr.es_la_casa AND al.tipo <> ''CONTAINER''::text AND x.stock_minimo > 0::numeric',
    'g'
  );

  -- inventario_ajeno_usd
  v_def := regexp_replace(
    v_def,
    'WHERE NOT pr\.es_la_casa\)\s+AS inventario_ajeno_usd',
    'WHERE NOT pr.es_la_casa AND al.tipo <> ''CONTAINER''::text) AS inventario_ajeno_usd',
    'g'
  );

  -- inventario_total_usd
  v_def := regexp_replace(
    v_def,
    'FROM v_existencias\)\s+AS inventario_total_usd',
    'FROM v_existencias WHERE COALESCE(v_existencias.almacen_tipo, ''''::text) <> ''CONTAINER''::text) AS inventario_total_usd',
    'g'
  );

  if position('''CONTAINER''' in v_def) = 0 then
    raise exception 'El anclaje de v_panel_resumen no encajo: no se toca la vista.';
  end if;

  execute 'create or replace view public.v_panel_resumen with (security_invoker = on) as ' || v_def;
  raise notice 'v_panel_resumen ahora excluye CONTAINER del valor $ del inventario general.';
end $panel$;

grant select on public.v_panel_resumen to authenticated;
