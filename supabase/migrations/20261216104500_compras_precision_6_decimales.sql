-- ============================================================================
-- COMPRAS (COTIZACIONES Y OC): PRECISIÓN EXACTA HASTA 6 DECIMALES (16/12/2026)
--
-- Elimina el redondeo automático a 2 decimales en `compras_ofertas` y
-- `compras_ordenes` para que al ingresar precios en divisa con 3–6 decimales
-- (ej. 96,01635 para cuadrar un monto exacto en Bs. a la tasa EUR/USD BCV)
-- el total de la oferta, la OC y su conversión a Bs. conserven la cifra exacta
-- sin arrastrar saltos por redondeo (ej. $96,02 -> Bs 96.952,43 vs Bs 96.948,74).
--
-- Además, ajusta la solicitud SP-2026-0017 / OC-2026-0074 (ESMERIL) para que
-- su precio unitario en divisa corresponda exactamente a Bs 96.948,74 a su
-- tasa de cotización.
-- ============================================================================

-- 1. Ampliar escala decimal en columnas monetarias de ofertas y OC (de 2 a 6).
--    Guarda, suelta temporalmente y recrea de forma automática todas las vistas
--    dependientes (ej. `retencion_ordenes`) y el trigger `trg_retenciones_al_dia`.
do $ampliar_columnas$
declare
  v_views   jsonb := '[]'::jsonb;
  v_row     record;
  v_v       jsonb;
  v_opts    text;
  v_priv    record;
begin
  for v_row in
    with recursive deps(oid, depth) as (
      select distinct rw.ev_class, 1
        from pg_depend d
        join pg_rewrite rw on rw.oid = d.objid
       where d.refobjid in ('public.compras_ordenes'::regclass, 'public.compras_ofertas'::regclass)
         and rw.ev_class not in ('public.compras_ordenes'::regclass, 'public.compras_ofertas'::regclass)
      union
      select distinct rw.ev_class, deps.depth + 1
        from deps
        join pg_depend d on d.refobjid = deps.oid
        join pg_rewrite rw on rw.oid = d.objid
       where rw.ev_class <> deps.oid
    ),
    unicas as (
      select oid, max(depth) as depth
        from deps
       group by oid
    )
    select u.oid,
           u.depth,
           n.nspname as schema_name,
           c.relname as view_name,
           pg_get_viewdef(u.oid, true) as view_def,
           c.reloptions,
           pg_get_userbyid(c.relowner) as owner_name,
           coalesce(
             (select jsonb_agg(jsonb_build_object(
                       'grantee', coalesce(nullif(a.grantee::regrole::text, '-'), 'PUBLIC'),
                       'privilege', a.privilege_type,
                       'grantable', a.is_grantable
                     ))
                from aclexplode(c.relacl) a),
             '[]'::jsonb
           ) as grants
      from unicas u
      join pg_class c on c.oid = u.oid
      join pg_namespace n on n.oid = c.relnamespace
     where c.relkind = 'v'
     order by u.depth asc, u.oid asc
  loop
    v_views := v_views || jsonb_build_array(jsonb_build_object(
      'schema', v_row.schema_name,
      'name', v_row.view_name,
      'def', v_row.view_def,
      'options', v_row.reloptions,
      'owner', v_row.owner_name,
      'grants', v_row.grants
    ));
  end loop;

  for v_row in
    select elem
      from jsonb_array_elements(v_views) with ordinality as t(elem, ord)
     order by ord desc
  loop
    execute format('drop view if exists %I.%I', v_row.elem ->> 'schema', v_row.elem ->> 'name');
  end loop;

  drop trigger if exists trg_retenciones_al_dia on public.compras_ordenes;

  alter table public.compras_ordenes
    alter column total                  type numeric(16, 6),
    alter column oferta_precio_efectivo type numeric(16, 6),
    alter column oferta_precio_bcv      type numeric(16, 6),
    alter column descuento_obtenido     type numeric(16, 6),
    alter column iva                    type numeric(16, 6),
    alter column igtf                   type numeric(16, 6),
    alter column ajuste                 type numeric(16, 6),
    alter column total_divisa           type numeric(16, 6);

  alter table public.compras_ofertas
    alter column precio_total    type numeric(16, 6),
    alter column precio_efectivo type numeric(16, 6),
    alter column descuento       type numeric(16, 6),
    alter column iva             type numeric(16, 6),
    alter column igtf            type numeric(16, 6),
    alter column ajuste          type numeric(16, 6);

  create trigger trg_retenciones_al_dia
    before update on public.compras_ordenes
    for each row
    when (new.pagada_en is null
          and new.retenciones <> '[]'::jsonb
          and (new.total is distinct from old.total
               or new.iva is distinct from old.iva
               or new.iva_incluido is distinct from old.iva_incluido
               or new.descuento_obtenido is distinct from old.descuento_obtenido
               or new.recibido_total is distinct from old.recibido_total
               or new.items is distinct from old.items))
    execute function private.compras_retenciones_al_dia();

  for v_v in select * from jsonb_array_elements(v_views) loop
    v_opts := '';
    if v_v -> 'options' is not null and jsonb_typeof(v_v -> 'options') = 'array' and jsonb_array_length(v_v -> 'options') > 0 then
      select ' with (' || string_agg(val, ', ') || ')'
        into v_opts
        from jsonb_array_elements_text(v_v -> 'options') val;
    end if;

    execute format('create view %I.%I%s as %s',
      v_v ->> 'schema', v_v ->> 'name', coalesce(v_opts, ''), v_v ->> 'def');

    if nullif(v_v ->> 'owner', '') is not null then
      execute format('alter view %I.%I owner to %I',
        v_v ->> 'schema', v_v ->> 'name', v_v ->> 'owner');
    end if;

    for v_priv in
      select g ->> 'grantee' as grantee,
             g ->> 'privilege' as privilege,
             coalesce((g ->> 'grantable')::boolean, false) as grantable
        from jsonb_array_elements(v_v -> 'grants') g
    loop
      execute format('grant %s on %I.%I to %s%s',
        v_priv.privilege,
        v_v ->> 'schema',
        v_v ->> 'name',
        case when upper(v_priv.grantee) = 'PUBLIC' then 'PUBLIC' else v_priv.grantee end,
        case when v_priv.grantable then ' with grant option' else '' end);
    end loop;
  end loop;
end
$ampliar_columnas$;

-- 2. Funciones de cálculo sin redondeo a 2 decimales (precisión 6 decimales)
create or replace function private.compras_total_items(p_items jsonb)
returns numeric
language sql
immutable
set search_path = ''
as $$
  select coalesce(round(sum(coalesce((i ->> 'cantidad')::numeric, 0) * coalesce((i ->> 'precio')::numeric, 0)), 6), 0)
    from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) i
   where coalesce((i ->> 'comprar')::boolean, true);
$$;

create or replace function private.compras_total_partes(
  p_subtotal numeric,
  p_descuento numeric,
  p_iva numeric,
  p_igtf numeric,
  p_iva_incluido boolean,
  p_ajuste numeric
) returns numeric
language sql
immutable
set search_path = ''
as $$
  select round(
           greatest(0, round(coalesce(p_subtotal, 0), 6) - greatest(0, coalesce(p_descuento, 0)))
           + case when coalesce(p_iva_incluido, false) then 0 else greatest(0, coalesce(p_iva, 0)) end
           + greatest(0, coalesce(p_igtf, 0))
           + round(coalesce(p_ajuste, 0), 6),
         6);
$$;

create or replace function private.compras_oferta_totales(p_items jsonb, out o_bcv numeric, out o_usd numeric)
language sql
immutable
set search_path = ''
as $$
  with r as (
    select distinct on (i ->> 'sku') i
      from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) with ordinality as e(i, n)
     where coalesce((i ->> 'comprar')::boolean, true)
     order by i ->> 'sku',
              coalesce((i ->> 'cantidad')::numeric, 0) * coalesce((i ->> 'precio')::numeric, 0) desc,
              n
  )
  select round(coalesce(sum(coalesce((i ->> 'cantidad')::numeric, 0) * coalesce((i ->> 'precio')::numeric, 0)), 0), 6),
         round(coalesce(sum(coalesce((i ->> 'cantidad')::numeric, 0) * coalesce((i ->> 'precio_usd')::numeric, 0)), 0), 6)
    from r;
$$;

create or replace function private.compras_normalizar_items_oferta(p_items jsonb, p_orden public.compras_ordenes)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_x      jsonb;
  v_n      integer := 0;
  v_out    jsonb := '[]'::jsonb;
  v_sp     jsonb;
  v_art    public.articulos;
  v_sku    text;
  v_nombre text;
  v_unidad text;
  v_cant   numeric;
  v_prec   numeric;
  v_usd    numeric;
  v_uc     text;
  v_factor numeric;
  v_ligado bigint;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'La cotización no trae productos.' using errcode = '22023';
  end if;
  if jsonb_array_length(p_items) > 300 then
    raise exception 'Una cotización lleva hasta 300 renglones.' using errcode = '22023';
  end if;

  for v_x in select * from jsonb_array_elements(p_items) loop
    v_n := v_n + 1;
    if jsonb_typeof(v_x) <> 'object' then
      raise exception 'El renglón % de la cotización no se entiende.', v_n using errcode = '22023';
    end if;

    v_sku := nullif(btrim(coalesce(v_x ->> 'sku', '')), '');
    select i into v_sp from jsonb_array_elements(p_orden.items) i where i ->> 'sku' = v_sku limit 1;
    v_art := null;
    v_ligado := null;

    if v_sp is not null then
      v_nombre := v_sp ->> 'nombre';
      v_unidad := v_sp ->> 'unidad';
      if (v_sp ->> 'articulo_id') is null then
        v_ligado := nullif(btrim(coalesce(v_x ->> 'articulo_id', '')), '')::bigint;
        if v_ligado is not null then
          select a.* into v_art from public.articulos a where a.id = v_ligado and a.activo;
          if v_art.id is null then
            raise exception '«%»: ese artículo no existe en el inventario o está inactivo.', v_nombre using errcode = '23503';
          end if;
        end if;
      end if;
    else
      v_ligado := nullif(btrim(coalesce(v_x ->> 'articulo_id', '')), '')::bigint;
      if v_ligado is null or not coalesce((v_x ->> 'agregado')::boolean, false) then
        raise exception 'El renglón % de la cotización no es de esta orden.', v_n using errcode = '22023';
      end if;
      select a.* into v_art from public.articulos a where a.id = v_ligado and a.activo;
      if v_art.id is null then
        raise exception 'El producto agregado no existe en el inventario o está inactivo.' using errcode = '23503';
      end if;
      v_sku := v_art.codigo;
      v_nombre := v_art.nombre;
      v_unidad := coalesce(private.en_mayuscula(nullif(btrim(coalesce(v_x ->> 'unidad', '')), '')), v_art.unidad);
    end if;

    begin
      v_cant := coalesce(nullif(btrim(coalesce(v_x ->> 'cantidad', '')), '')::numeric, 0);
      v_prec := round(coalesce(nullif(btrim(coalesce(v_x ->> 'precio', '')), '')::numeric, 0), 6);
      v_usd := round(nullif(btrim(coalesce(v_x ->> 'precio_usd', '')), '')::numeric, 6);
      v_factor := nullif(btrim(coalesce(v_x ->> 'factor_compra', '')), '')::numeric;
    exception when others then
      raise exception '«%»: una cantidad o un precio no se entiende.', v_nombre using errcode = '22023';
    end;

    if v_cant < 0 or v_prec < 0 or coalesce(v_usd, 0) < 0 then
      raise exception '«%»: la cantidad y los precios no pueden ser negativos.', v_nombre using errcode = '22023';
    end if;

    v_uc := private.en_mayuscula(nullif(btrim(coalesce(v_x ->> 'unidad_compra', '')), ''));
    if v_uc is not null and v_uc = upper(coalesce(v_unidad, '')) then
      v_uc := null;
    end if;
    if v_uc is not null and coalesce(v_factor, 0) <= 0 then
      raise exception '%: indicá cuántas % trae cada %.', v_nombre, coalesce(v_unidad, 'unidades'), v_uc
        using errcode = '22023';
    end if;
    if v_uc is null then
      v_factor := null;
    end if;

    v_out := v_out || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(
      'sku', v_sku,
      'nombre', v_nombre,
      'cantidad', v_cant,
      'precio', v_prec,
      'precio_usd', nullif(v_usd, 0),
      'unidad', v_unidad,
      'marca', private.en_mayuscula(nullif(btrim(coalesce(v_x ->> 'marca', '')), '')),
      'modelo', private.en_mayuscula(nullif(btrim(coalesce(v_x ->> 'modelo', '')), '')),
      'unidad_compra', v_uc,
      'factor_compra', v_factor,
      'articulo_id', case when v_art.id is not null then v_art.id end,
      'articulo_nombre', case when v_art.id is not null then v_art.nombre end,
      'agregado', case when v_sp is null then true end)));
  end loop;

  return v_out;
end;
$$;

create or replace function private.compras_armar_oc(
  p_items jsonb,
  p_oferta public.compras_ofertas,
  p_seleccion jsonb,
  p_modalidad text
) returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_sel       jsonb;
  v_sku       text;
  v_idx       integer;
  v_fila      jsonb;
  v_sp        jsonb;
  v_unit      numeric;
  v_cant      numeric;
  v_items     jsonb := '[]'::jsonb;
  v_faltan    text[] := '{}';
  v_sin_usd   text[] := '{}';
  v_vistos    text[] := '{}';
  v_sub       numeric := 0;
  v_bcv       numeric := 0;
  v_usd       numeric := 0;
  v_todo_usd  boolean := true;
  v_gross_of  numeric;
  v_gross     numeric := 0;
  v_frac      numeric;
  v_desc      numeric;
  v_iva       numeric;
  v_igtf      numeric;
  v_efe       numeric;
  v_aj        numeric;
  v_tot       numeric;
  v_tot_div   numeric;
begin
  if p_modalidad not in ('usd', 'bs') then
    raise exception 'Indicá cómo se va a pagar: en $ (divisa) o en Bs al cambio (BCV).' using errcode = '22023';
  end if;

  if p_seleccion is null or jsonb_typeof(p_seleccion) <> 'array' or jsonb_array_length(p_seleccion) = 0 then
    raise exception 'Tildá al menos un producto para comprarle a este proveedor' using errcode = '22023';
  end if;

  for v_sel in select * from jsonb_array_elements(p_seleccion) loop
    v_sku := nullif(btrim(coalesce(v_sel ->> 'sku', '')), '');
    if v_sku is null or v_sku = any (v_vistos) then
      raise exception 'Un producto viene vacío o dos veces en la selección.' using errcode = '22023';
    end if;
    v_vistos := v_vistos || v_sku;

    v_idx := nullif(btrim(coalesce(v_sel ->> 'idx', '')), '')::integer;
    v_fila := null;
    if v_idx is not null then
      v_fila := p_oferta.items -> v_idx;
      if v_fila is null or v_fila ->> 'sku' is distinct from v_sku then
        raise exception 'La marca elegida no es de esta cotización.' using errcode = '22023';
      end if;
    else
      select i into v_fila
        from jsonb_array_elements(p_oferta.items) with ordinality as e(i, n)
       where i ->> 'sku' = v_sku and coalesce((i ->> 'comprar')::boolean, true)
       order by coalesce((i ->> 'cantidad')::numeric, 0) * coalesce((i ->> 'precio')::numeric, 0) desc, n
       limit 1;
    end if;

    select i into v_sp from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) i where i ->> 'sku' = v_sku limit 1;

    v_unit := case when coalesce((v_fila ->> 'precio')::numeric, 0) > 0 then (v_fila ->> 'precio')::numeric
                   else coalesce((v_fila ->> 'precio_usd')::numeric, 0) end;
    if v_fila is null or v_unit <= 0 then
      v_faltan := v_faltan || coalesce(v_sp ->> 'nombre', v_fila ->> 'nombre', v_sku);
      continue;
    end if;

    if coalesce((v_fila ->> 'precio_usd')::numeric, 0) <= 0 then
      v_todo_usd := false;
      v_sin_usd := v_sin_usd || coalesce(v_sp ->> 'nombre', v_fila ->> 'nombre', v_sku);
    end if;

    v_cant := case when coalesce((v_fila ->> 'cantidad')::numeric, 0) > 0 then (v_fila ->> 'cantidad')::numeric
                   else coalesce((v_sp ->> 'cantidad')::numeric, 0) end;
    if v_cant <= 0 then
      v_faltan := v_faltan || coalesce(v_sp ->> 'nombre', v_fila ->> 'nombre', v_sku);
      continue;
    end if;

    v_gross := v_gross + v_cant * v_unit;
    v_bcv := v_bcv + v_cant * coalesce((v_fila ->> 'precio')::numeric, 0);
    v_usd := v_usd + v_cant * coalesce((v_fila ->> 'precio_usd')::numeric, 0);
    if p_modalidad = 'usd' then
      v_unit := coalesce((v_fila ->> 'precio_usd')::numeric, 0);
    end if;
    v_sub := v_sub + v_cant * v_unit;

    v_items := v_items || jsonb_build_array(
      coalesce(v_sp, '{}'::jsonb)
      || jsonb_strip_nulls(jsonb_build_object(
           'sku', v_sku,
           'nombre', coalesce(v_sp ->> 'nombre', v_fila ->> 'nombre'),
           'cantidad', v_cant,
           'precio', v_unit,
           'precio_usd', nullif(coalesce((v_fila ->> 'precio_usd')::numeric, 0), 0),
           'precio_bcv', nullif(coalesce((v_fila ->> 'precio')::numeric, 0), 0),
           'unidad', coalesce(v_sp ->> 'unidad', v_fila ->> 'unidad'),
           'marca', v_fila ->> 'marca',
           'modelo', v_fila ->> 'modelo',
           'unidad_compra', v_fila ->> 'unidad_compra',
           'factor_compra', (v_fila ->> 'factor_compra')::numeric,
           'articulo_id', coalesce((v_sp ->> 'articulo_id')::bigint, (v_fila ->> 'articulo_id')::bigint),
           'articulo_nombre', v_fila ->> 'articulo_nombre',
           'agregado', case when v_sp is null then true end))
      || jsonb_build_object('comprar', true));
  end loop;

  if cardinality(v_faltan) > 0 then
    raise exception 'Esta oferta no cotiza %. Elegí otra oferta o cargá esos precios primero.',
      array_to_string(v_faltan, ', ') using errcode = '22023';
  end if;

  if p_modalidad = 'usd' and not v_todo_usd then
    raise exception 'Esta oferta no cotizó precio en USD para %: elegí «Pagar en Bs al cambio (tasa BCV)».',
      array_to_string(v_sin_usd, ', ') using errcode = '22023';
  end if;

  if round(v_sub, 6) <= 0 then
    raise exception 'No se puede crear la OC: todos los productos están en $0. Cargá al menos un precio antes de aceptar la oferta.'
      using errcode = '22023';
  end if;

  v_gross_of := coalesce(nullif(round(p_oferta.precio_total, 6), 0),
                         (select o_usd from private.compras_oferta_totales(p_oferta.items)));
  v_frac := case when coalesce(v_gross_of, 0) > 0 then least(1, round(v_gross, 6) / v_gross_of)
                 when v_gross > 0 then 1 else 0 end;

  v_desc := nullif(round(greatest(coalesce(p_oferta.descuento, 0), 0) * v_frac, 6), 0);
  v_iva  := nullif(round(greatest(coalesce(p_oferta.iva, 0), 0) * v_frac, 6), 0);
  v_igtf := nullif(round(greatest(coalesce(p_oferta.igtf, 0), 0) * v_frac, 6), 0);
  v_efe  := nullif(round(greatest(coalesce(p_oferta.precio_efectivo, 0), 0) * v_frac, 6), 0);
  v_aj   := nullif(round(coalesce(p_oferta.ajuste, 0) * v_frac, 6), 0);

  v_tot := private.compras_total_partes(v_sub, v_desc, v_iva, v_igtf, p_oferta.iva_incluido, v_aj);
  v_tot_div := case when v_todo_usd
                    then private.compras_total_partes(v_usd, v_desc, v_iva, v_igtf, p_oferta.iva_incluido, v_aj) end;

  return jsonb_build_object(
    'items', v_items,
    'skus', to_jsonb(v_vistos),
    'subtotal', round(v_sub, 6),
    'descuento', v_desc,
    'iva', v_iva,
    'igtf', v_igtf,
    'iva_incluido', coalesce(p_oferta.iva_incluido, false),
    'ajuste', v_aj,
    'ajuste_motivo', case when v_aj is not null then p_oferta.ajuste_motivo end,
    'total', v_tot,
    'total_divisa', v_tot_div,
    'precio_bcv', nullif(round(v_bcv, 6), 0),
    'precio_efectivo', case when v_todo_usd then coalesce(v_efe, nullif(round(v_usd, 6), 0)) end,
    'fraccion', v_frac);
end;
$$;

-- 3. Actualizar redondeos en `compras_editar_oc` y `compras_guardar_oferta` sin perder cambios recientes
do $actualizar_rpcs$
declare
  v_def text;
begin
  if to_regprocedure('public.compras_editar_oc(bigint, jsonb)') is not null then
    v_def := pg_get_functiondef('public.compras_editar_oc(bigint, jsonb)'::regprocedure);
    v_def := replace(v_def,
      'v_prec := round(coalesce(nullif(btrim(coalesce(v_x ->> ''precio'', '''')), '''')::numeric, 0), 4);',
      'v_prec := round(coalesce(nullif(btrim(coalesce(v_x ->> ''precio'', '''')), '''')::numeric, 0), 6);');
    v_def := replace(v_def,
      'nullif(round(greatest(coalesce(nullif(p_datos ->> ''descuento'', '''')::numeric, 0), 0), 2), 0)',
      'nullif(round(greatest(coalesce(nullif(p_datos ->> ''descuento'', '''')::numeric, 0), 0), 6), 0)');
    v_def := replace(v_def,
      'nullif(round(greatest(coalesce(nullif(p_datos ->> ''iva'', '''')::numeric, 0), 0), 2), 0)',
      'nullif(round(greatest(coalesce(nullif(p_datos ->> ''iva'', '''')::numeric, 0), 0), 6), 0)');
    v_def := replace(v_def,
      'nullif(round(greatest(coalesce(nullif(p_datos ->> ''igtf'', '''')::numeric, 0), 0), 2), 0)',
      'nullif(round(greatest(coalesce(nullif(p_datos ->> ''igtf'', '''')::numeric, 0), 0), 6), 0)');
    v_def := replace(v_def,
      'nullif(round(coalesce(nullif(p_datos ->> ''ajuste'', '''')::numeric, 0), 2), 0)',
      'nullif(round(coalesce(nullif(p_datos ->> ''ajuste'', '''')::numeric, 0), 6), 0)');
    execute v_def;
  end if;

  if to_regprocedure('public.compras_guardar_oferta(bigint, bigint, bigint, jsonb, jsonb, text)') is not null then
    v_def := pg_get_functiondef('public.compras_guardar_oferta(bigint, bigint, bigint, jsonb, jsonb, text)'::regprocedure);
    v_def := replace(v_def,
      'nullif(round(greatest(coalesce(nullif(p_datos ->> ''descuento'', '''')::numeric, 0), 0), 2), 0)',
      'nullif(round(greatest(coalesce(nullif(p_datos ->> ''descuento'', '''')::numeric, 0), 0), 6), 0)');
    v_def := replace(v_def,
      'nullif(round(greatest(coalesce(nullif(p_datos ->> ''iva'', '''')::numeric, 0), 0), 2), 0)',
      'nullif(round(greatest(coalesce(nullif(p_datos ->> ''iva'', '''')::numeric, 0), 0), 6), 0)');
    v_def := replace(v_def,
      'nullif(round(greatest(coalesce(nullif(p_datos ->> ''igtf'', '''')::numeric, 0), 0), 2), 0)',
      'nullif(round(greatest(coalesce(nullif(p_datos ->> ''igtf'', '''')::numeric, 0), 0), 6), 0)');
    v_def := replace(v_def,
      'nullif(round(coalesce(nullif(p_datos ->> ''ajuste'', '''')::numeric, 0), 2), 0)',
      'nullif(round(coalesce(nullif(p_datos ->> ''ajuste'', '''')::numeric, 0), 6), 0)');
    execute v_def;
  end if;
end
$actualizar_rpcs$;

-- 4. Acomodar específicamente SP-2026-0017 / OC-2026-0074 (ESMERIL) para que
--    su total en divisa a su tasa EUR BCV sea exactamente Bs 96.948,74.
do $acomodar_oc_0074$
declare
  v_o         public.compras_ordenes;
  v_of        public.compras_ofertas;
  v_tasa      numeric;
  v_precio    numeric;
  v_iva       numeric;
  v_items_oc  jsonb;
  v_items_of  jsonb;
begin
  select * into v_o
    from public.compras_ordenes
   where oc_codigo = 'OC-2026-0074'
      or codigo = 'SP-2026-0017'
   order by (oc_codigo = 'OC-2026-0074') desc, id desc
   limit 1
   for update;

  if not found then
    return;
  end if;

  select * into v_of
    from public.compras_ofertas
   where orden_id = coalesce(v_o.parent_orden_id, v_o.id)
     and estado = 'aceptada'
   order by id desc
   limit 1
   for update;

  v_tasa := coalesce(
    nullif((v_o.oferta_detalle ->> 'tasa_bs')::numeric, 0),
    nullif((v_of.detalle ->> 'tasa_bs')::numeric, 0),
    (select t.tasa from public.obtener_tasa('EUR', 'VES', (coalesce(v_o.oc_creada_en, v_o.creado_en) at time zone 'America/Caracas')::date, 'BCV') t),
    (select t.tasa from public.obtener_tasa('EUR', 'VES', current_date, 'BCV') t)
  );

  if v_tasa is null or v_tasa <= 0 then
    return;
  end if;

  -- Precio exacto en divisa para que precio * tasa = Bs 96.948,74
  v_precio := round(96948.74 / v_tasa, 6);
  v_iva := case
    when v_o.iva_incluido and coalesce(v_o.iva, 0) > 0 then round(v_precio * 16 / 116, 6)
    else v_o.iva
  end;

  select jsonb_agg(
           case
             when coalesce((i ->> 'comprar')::boolean, true)
               then i || jsonb_build_object('precio', v_precio, 'precio_bcv', v_precio)
             else i
           end
           order by n
         )
    into v_items_oc
    from jsonb_array_elements(v_o.items) with ordinality as e(i, n);

  update public.compras_ordenes
     set items             = v_items_oc,
         total             = private.compras_total_partes(v_precio, descuento_obtenido, v_iva, igtf, iva_incluido, ajuste),
         oferta_precio_bcv = v_precio,
         iva               = v_iva
   where id = v_o.id;

  if v_of.id is not null then
    select jsonb_agg(
             case
               when coalesce((i ->> 'comprar')::boolean, true)
                 then i || jsonb_build_object('precio', v_precio)
               else i
             end
             order by n
           )
      into v_items_of
      from jsonb_array_elements(v_of.items) with ordinality as e(i, n);

    update public.compras_ofertas
       set items        = v_items_of,
           precio_total = v_precio,
           iva          = case
                            when iva_incluido and coalesce(iva, 0) > 0 then round(v_precio * 16 / 116, 6)
                            else iva
                          end
     where id = v_of.id;
  end if;
end
$acomodar_oc_0074$;
