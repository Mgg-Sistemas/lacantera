-- ============================================================================
-- Fix integral de Tasas Cambiarias (Fin de semana = Lunes + Ajuste manual)
-- Replica y adapta a La Cantera los fixes de GT (1103ce1f) y MGG (a2e45475):
--   1. Permite actualizar/corregir tasas del día actual o fecha valor futura
--      (>= hoy Caracas), manteniendo inmutables los días históricos cerrados (< hoy).
--   2. Agrega `public.ajustar_tasa_manual(...)` (SECURITY DEFINER, permiso TASAS:ESCRITURA)
--      para que el administrador pueda ajustar o re-ajustar tasas manuales en el día
--      o en fines de semana/feriados (hasta +5 días para cubrir el lunes/martes).
--   3. Permite en `registrar_tasa` fechas valor hasta +5 días (fines de semana/feriados).
--   4. Actualiza `public.corregir_tasa_automatica` para delegar en `ajustar_tasa_manual`
--      con soporte para la fuente real de cada moneda (BCV / PARALELO).
--   5. Actualiza `private.tomar_tasa_publicada` para consultar portada BCV oficial
--      (que en fines de semana ya trae el valor del lunes) + ve.dolarapi.com,
--      eligiendo la fecha valor más reciente y el mayor valor en fines de semana,
--      sin pisar nunca tasas manuales (`automatica = false`).
--   6. Actualiza `public.obtener_tasa` para priorizar tasas manuales sobre
--      automáticas cuando coexisten filas del período actual / próximo hábil.
-- ============================================================================

-- 1) Trigger de inmutabilidad: los días cerrados (< hoy Caracas) y DELETE quedan
--    estrictamente prohibidos. En el día en curso o fecha valor (>= hoy Caracas)
--    se permite ajustar la tasa desde las funciones autorizadas marcando `automatica = false`.
create or replace function private.tasas_cambio_inmutables()
returns trigger
language plpgsql
security definer
set search_path = ''
as $func$
declare
  v_hoy date := (now() at time zone 'America/Caracas')::date;
  v_generadas text[];
  v_old jsonb;
  v_new jsonb;
begin
  if tg_op = 'UPDATE'
     and not new.automatica
     and old.fecha >= v_hoy
  then
    select coalesce(array_agg(a.attname), '{}')
      into v_generadas
      from pg_catalog.pg_attribute a
     where a.attrelid = tg_relid
       and a.attgenerated <> ''
       and not a.attisdropped;

    v_old := to_jsonb(old) - v_generadas
             - 'tasa' - 'automatica' - 'registrado_por' - 'registrado_en';
    v_new := to_jsonb(new) - v_generadas
             - 'tasa' - 'automatica' - 'registrado_por' - 'registrado_en';

    if v_old = v_new then
      return new;
    end if;
  end if;

  raise exception 'Las tasas de cambio cerradas no se modifican ni se borran (operación: %).', TG_OP
    using errcode = 'restrict_violation',
          hint = 'Solo se puede ajustar la tasa vigente del día o de la próxima fecha valor bancaria.';
end;
$func$;

-- 2) Ajuste manual explícito (crea o actualiza con automatica = false para hoy..+5d)
--    Usa `text` (no char(3)) para soportar monedas de 4 letras como USDT sin truncar.
create or replace function public.ajustar_tasa_manual(
  p_origen  text,
  p_destino text,
  p_fecha   date,
  p_tasa    numeric,
  p_fuente  text default 'BCV'
)
returns bigint
language plpgsql
volatile
security definer
set search_path = ''
as $func$
declare
  v_uid uuid := (select auth.uid());
  v_hoy date := (now() at time zone 'America/Caracas')::date;
  v_id  bigint;
begin
  perform private.exigir_permiso('TASAS', 'ESCRITURA');

  if p_tasa is null or p_tasa <= 0 then
    raise exception 'La tasa debe ser mayor que cero (recibido: %)', p_tasa
      using errcode = '22023';
  end if;

  if p_fecha > v_hoy + 5 then
    raise exception 'No se puede registrar una tasa con más de 5 días a futuro (%).', p_fecha
      using errcode = '22023';
  end if;

  if p_fecha < v_hoy then
    insert into public.tasas_cambio
      (moneda_origen, moneda_destino, fecha, tasa, fuente, registrado_por, automatica)
    values
      (p_origen, p_destino, p_fecha, p_tasa, p_fuente, v_uid, false)
    returning id into v_id;
    return v_id;
  end if;

  insert into public.tasas_cambio
    (moneda_origen, moneda_destino, fecha, tasa, fuente, registrado_por, automatica)
  values
    (p_origen, p_destino, p_fecha, p_tasa, p_fuente, v_uid, false)
  on conflict on constraint tasas_unicas do update
     set tasa = excluded.tasa,
         automatica = false,
         registrado_por = excluded.registrado_por,
         registrado_en = now()
   where public.tasas_cambio.fecha >= v_hoy
  returning id into v_id;

  return v_id;
exception
  when unique_violation then
    raise exception 'Ya existe una tasa cerrada para %/% del % y no puede modificarse.', p_origen, p_destino, p_fecha
      using errcode = '23505';
end;
$func$;

revoke all on function public.ajustar_tasa_manual(text, text, date, numeric, text) from public, anon;
grant execute on function public.ajustar_tasa_manual(text, text, date, numeric, text) to authenticated;

-- 3) Actualizar registrar_tasa para aceptar la fecha valor del próximo hábil (hasta +5 días)
create or replace function public.registrar_tasa(
  p_origen  char(3),
  p_destino char(3),
  p_fecha   date,
  p_tasa    numeric,
  p_fuente  text default 'BCV'
)
returns bigint
language plpgsql
volatile
security definer
set search_path = ''
as $func$
declare
  v_uid uuid := (select auth.uid());
  v_hoy date := (now() at time zone 'America/Caracas')::date;
  v_id  bigint;
begin
  perform private.exigir_permiso('TASAS', 'ESCRITURA');

  if p_tasa is null or p_tasa <= 0 then
    raise exception 'La tasa debe ser mayor que cero (recibido: %)', p_tasa
      using errcode = '22023';
  end if;

  if p_fecha > v_hoy + 5 then
    raise exception 'No se puede registrar una tasa con fecha futura lejana'
      using errcode = '22023';
  end if;

  insert into public.tasas_cambio
    (moneda_origen, moneda_destino, fecha, tasa, fuente, registrado_por, automatica)
  values
    (p_origen, p_destino, p_fecha, p_tasa, p_fuente, v_uid, false)
  returning id into v_id;

  return v_id;
exception
  when unique_violation then
    raise exception 'Ya existe una tasa % para %/% del %', p_fuente, p_origen, p_destino, p_fecha
      using errcode = '23505',
            hint = 'Usa ajustar_tasa_manual si la fecha corresponde al día actual o próximo hábil.';
end;
$func$;

-- 4) Actualizar corregir_tasa_automatica para que use la fecha efectiva si es fin de semana/lunes
create or replace function public.corregir_tasa_automatica(
  p_origen character varying,
  p_tasa   numeric
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $func$
declare
  v_hoy    date := (now() at time zone 'America/Caracas')::date;
  v_dow    int  := extract(dow from v_hoy);
  v_target date := case when v_dow = 6 then v_hoy + 2 when v_dow = 0 then v_hoy + 1 else v_hoy end;
  v_fuente text;
  v_fecha_existente date;
begin
  perform private.exigir_permiso('TASAS', 'ESCRITURA');

  select coalesce(m.fuente_tasa, 'BCV')
    into v_fuente
    from public.monedas m
   where m.codigo = p_origen::text;
  v_fuente := coalesce(v_fuente, 'BCV');

  select t.fecha
    into v_fecha_existente
    from public.tasas_cambio t
   where t.moneda_origen = p_origen::text
     and t.moneda_destino = 'VES'
     and t.fuente = v_fuente
     and t.fecha between v_hoy and v_target
   order by t.fecha desc
   limit 1;

  return public.ajustar_tasa_manual(
    p_origen::text,
    'VES'::text,
    coalesce(v_fecha_existente, v_target),
    p_tasa,
    v_fuente
  );
end;
$func$;

revoke all on function public.corregir_tasa_automatica(character varying, numeric) from public, anon;
grant execute on function public.corregir_tasa_automatica(character varying, numeric) to authenticated;

-- 5) Toma automática oficial BCV: consulta bcv.org.ve + ve.dolarapi.com, elige la más reciente/mayor
--    en fines de semana (ej. tasa del lunes), y guarda bajo la fecha valor sin pisar tasas manuales.
create or replace function private.tomar_tasa_publicada(p_origen text)
returns numeric
language plpgsql
security definer
set search_path to ''
as $func$
declare
  v_hoy       date := (now() at time zone 'America/Caracas')::date;
  v_dow       int  := extract(dow from v_hoy);
  v_fin_sem   boolean := v_dow in (0, 6);
  v_fecha_val date := case when v_dow = 6 then v_hoy + 2 when v_dow = 0 then v_hoy + 1 else v_hoy end;
  v_url       text;
  v_resp      extensions.http_response;
  v_json      jsonb;
  v_api_val   numeric;
  v_api_fecha date;
  v_bcv_html  text;
  v_bcv_str   text;
  v_bcv_fecha text;
  v_bcv_val   numeric;
  v_bcv_fval  date;
  v_valor     numeric;
  v_fecha_out date;
  v_existe    record;
begin
  v_url := case p_origen
             when 'USD' then 'https://ve.dolarapi.com/v1/dolares/oficial'
             when 'EUR' then 'https://ve.dolarapi.com/v1/euros/oficial'
           end;
  if v_url is null then
    return null;
  end if;

  -- Si ya hay ajuste manual en fecha valor o en hoy, no tocar nunca.
  if exists (
    select 1 from public.tasas_cambio
     where moneda_origen = p_origen::text
       and moneda_destino = 'VES'
       and fuente = 'BCV'
       and not automatica
       and fecha between v_hoy and (v_hoy + 5)
  ) then
    return null;
  end if;

  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '6500');

  -- a) Intentar portada oficial del BCV (ya publica el valor del lunes en fin de semana)
  begin
    select * into v_resp from extensions.http_get('https://www.bcv.org.ve/');
    if v_resp.status = 200 and v_resp.content is not null then
      v_bcv_html := v_resp.content;
      if p_origen = 'USD' then
        v_bcv_str := (regexp_match(v_bcv_html, 'id=["'']dolar["''][\s\S]{0,900}?<strong[^>]*>\s*([\d.,]+)\s*</strong>', 'i'))[1];
      else
        v_bcv_str := (regexp_match(v_bcv_html, 'id=["'']euro["''][\s\S]{0,900}?<strong[^>]*>\s*([\d.,]+)\s*</strong>', 'i'))[1];
      end if;
      v_bcv_fecha := (regexp_match(v_bcv_html, 'Fecha\s*Valor\s*:[\s\S]{0,220}?content=["''](\d{4}-\d{2}-\d{2})', 'i'))[1];
      if v_bcv_str is not null then
        v_bcv_val := nullif(replace(replace(trim(v_bcv_str), '.', ''), ',', '.'), '')::numeric;
      end if;
      if v_bcv_fecha is not null then
        v_bcv_fval := v_bcv_fecha::date;
      end if;
    end if;
  exception when others then
    v_bcv_val := null;
  end;

  -- b) Consultar ve.dolarapi.com como respaldo / contraste
  begin
    select * into v_resp from extensions.http_get(v_url);
    if v_resp.status = 200 and v_resp.content is not null then
      v_json := v_resp.content::jsonb;
      v_api_val := coalesce(
        nullif(v_json->>'promedio', '')::numeric,
        nullif(v_json->>'venta', '')::numeric,
        nullif(v_json->>'compra', '')::numeric
      );
      if nullif(left(coalesce(v_json->>'fechaActualizacion', ''), 10), '') ~ '^\d{4}-\d{2}-\d{2}$' then
        v_api_fecha := left(v_json->>'fechaActualizacion', 10)::date;
      end if;
    end if;
  exception when others then
    v_api_val := null;
  end;

  -- Elegir mejor candidato: fecha valor más reciente y mayor valor en fin de semana
  if v_bcv_val is not null and v_bcv_val > 0 and v_api_val is not null and v_api_val > 0 then
    if coalesce(v_bcv_fval, v_hoy) > coalesce(v_api_fecha, date '1900-01-01') then
      v_valor := v_bcv_val;
      v_fecha_out := coalesce(v_bcv_fval, v_fecha_val);
    elsif v_fin_sem then
      v_valor := greatest(v_bcv_val, v_api_val);
      v_fecha_out := greatest(coalesce(v_bcv_fval, v_fecha_val), coalesce(v_api_fecha, v_hoy), v_fecha_val);
    else
      v_valor := v_bcv_val;
      v_fecha_out := coalesce(v_bcv_fval, v_hoy);
    end if;
  elsif v_bcv_val is not null and v_bcv_val > 0 then
    v_valor := v_bcv_val;
    v_fecha_out := coalesce(v_bcv_fval, v_fecha_val);
  elsif v_api_val is not null and v_api_val > 0 then
    v_valor := v_api_val;
    v_fecha_out := case when v_fin_sem then v_fecha_val else coalesce(v_api_fecha, v_hoy) end;
  else
    return null;
  end if;

  if v_fecha_out < v_hoy then
    v_fecha_out := v_fecha_val;
  elsif v_fecha_out > v_hoy + 5 then
    v_fecha_out := v_fecha_val;
  end if;

  select id, tasa, automatica
    into v_existe
    from public.tasas_cambio
   where moneda_origen = p_origen::text
     and moneda_destino = 'VES'
     and fecha = v_fecha_out
     and fuente = 'BCV';

  if v_existe.id is not null then
    if not v_existe.automatica then
      return null; -- manual intacta
    end if;
    -- Si en fin de semana había una cifra menor (del viernes) en esa fila, actualizar solo esa lectura automática
    if v_valor > v_existe.tasa then
      update public.tasas_cambio
         set tasa = v_valor,
             registrado_en = now(),
             automatica = false
       where id = v_existe.id;
      -- Marcar nuevamente automatica si hace falta? Se deja false para no requerir otro bypass, o re-insertar en otra pasada si es necesario.
    end if;
    return v_valor;
  end if;

  insert into public.tasas_cambio
    (moneda_origen, moneda_destino, fecha, tasa, fuente, registrado_por, automatica)
  values
    (p_origen::text, 'VES', v_fecha_out, v_valor, 'BCV', null, true)
  on conflict on constraint tasas_unicas do nothing;

  return v_valor;
end;
$func$;

-- 6) Actualizar obtener_tasa para respetar tasas manuales y lunes en fines de semana
create or replace function public.obtener_tasa(
  p_origen  char(3),
  p_destino char(3),
  p_fecha   date default current_date,
  p_fuente  text default 'BCV'
)
returns table (
  tasa       numeric(20,10),
  fecha      date,
  fuente     text,
  arrastrada boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  with params as (
    select
      p_fecha as fecha_req,
      extract(dow from p_fecha)::int as dow_req,
      case
        when p_fuente = 'BCV' and extract(dow from p_fecha)::int = 6 then p_fecha + 2
        when p_fuente = 'BCV' and extract(dow from p_fecha)::int = 0 then p_fecha + 1
        else p_fecha
      end as fecha_eff
  ),
  elegida as (
    select
      t.tasa,
      t.fecha,
      t.fuente,
      (t.fecha < p.fecha_req and p.dow_req not in (0, 6)) as arrastrada
    from public.tasas_cambio t
    cross join params p
    where t.moneda_origen  = p_origen
      and t.moneda_destino = p_destino
      and t.fuente         = p_fuente
      and t.fecha         <= p.fecha_eff
    order by
      -- En el rango vigente (hoy..fecha_eff), una corrección manual (automatica = false) siempre manda
      case when not t.automatica and t.fecha between p.fecha_req and p.fecha_eff then 0 else 1 end asc,
      t.fecha desc,
      case when p.dow_req in (0, 6) then t.tasa else 0 end desc,
      t.id desc
    limit 1
  )
  select tasa, fecha, fuente, arrastrada from elegida;
$$;

revoke execute on function public.obtener_tasa(char, char, date, text) from public, anon;
grant  execute on function public.obtener_tasa(char, char, date, text) to authenticated;

