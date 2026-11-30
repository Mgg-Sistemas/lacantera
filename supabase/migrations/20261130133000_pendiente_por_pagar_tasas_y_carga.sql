-- ============================================================================
-- GASTOS › PENDIENTE POR PAGAR · TASA POR CUENTA Y CARGA INICIAL (30/11/2026)
--
-- 1. Permite asignar a cada cuenta por pagar (y a cada abono) su propia tasa
--    de referencia:
--      - USD_BCV      : Dólar BCV (por defecto)
--      - EUR_BCV      : Euro BCV
--      - USDT_BINANCE : USDT Binance P2P
--      - MANUAL       : Tasa personalizada (Bs por unidad de divisa)
-- 2. Agrega RPC `cambiar_tasa_cuenta_por_pagar` para cambiar la tasa de
--    cualquier cuenta vigente desde la tabla (incluso si ya tiene abonos).
-- 3. Carga de forma idempotente las 7 cuentas pendientes de los reportes del
--    28/11/2026, incluyendo los 2 abonos históricos del Payloder 980.
-- ============================================================================

-- ─────────────────────────────── columnas ───────────────────────────────────

alter table public.gastos_por_pagar
  add column if not exists tipo_tasa text not null default 'USD_BCV'
    check (tipo_tasa in ('USD_BCV', 'EUR_BCV', 'USDT_BINANCE', 'MANUAL')),
  add column if not exists tasa_manual numeric(18,6)
    check (tasa_manual is null or tasa_manual > 0);

alter table public.gastos_por_pagar_abonos
  add column if not exists tipo_tasa text not null default 'USD_BCV'
    check (tipo_tasa in ('USD_BCV', 'EUR_BCV', 'USDT_BINANCE', 'MANUAL'));

-- ─────────────────────────────── vistas ─────────────────────────────────────
-- Se preservan exactamente las columnas previas en el mismo orden y se añaden
-- las nuevas al final para no romper `create or replace view`.

create or replace view public.v_gastos_por_pagar
  with (security_invoker = on) as
with abonado as (
  select a.cuenta_id,
         sum(a.monto_en_moneda_cuenta) as abonado,
         count(*)                      as abonos,
         max(a.fecha)                  as ultimo_abono
    from public.gastos_por_pagar_abonos a
   where a.anulado_en is null
   group by a.cuenta_id
)
select c.id,
       c.numero,
       c.fecha,
       c.proveedor,
       c.numero_factura,
       c.sin_factura,
       c.descripcion,
       c.moneda,
       c.monto,
       c.vence,
       c.observacion,
       c.registrado_por,
       c.registrado_en,
       c.actualizado_por,
       c.actualizado_en,
       c.anulada_en,
       c.anulada_por,
       c.motivo_anulacion,
       coalesce(ab.abonado, 0)                         as abonado,
       greatest(c.monto - coalesce(ab.abonado, 0), 0)  as saldo,
       coalesce(ab.abonos, 0)::int                     as abonos,
       ab.ultimo_abono,
       case
         when c.anulada_en is not null                   then 'ANULADA'
         when c.monto - coalesce(ab.abonado, 0) <= 0.01  then 'PAGADA'
         when coalesce(ab.abonado, 0) > 0                then 'ABONADA'
         else 'PENDIENTE'
       end                                             as estado,
       p.nombre as registrado_por_nombre,
       u.nombre as actualizado_por_nombre,
       x.nombre as anulada_por_nombre,
       c.tipo_tasa,
       c.tasa_manual
  from public.gastos_por_pagar c
  left join abonado ab on ab.cuenta_id = c.id
  left join public.perfiles p on p.id = c.registrado_por
  left join public.perfiles u on u.id = c.actualizado_por
  left join public.perfiles x on x.id = c.anulada_por;

create or replace view public.v_gastos_por_pagar_abonos
  with (security_invoker = on) as
select a.id,
       a.cuenta_id,
       a.fecha,
       a.moneda,
       a.monto,
       a.tasa,
       a.monto_en_moneda_cuenta,
       a.referencia,
       a.nota,
       a.registrado_por,
       a.registrado_en,
       a.anulado_en,
       a.anulado_por,
       a.motivo_anulacion,
       c.numero as cuenta_numero,
       c.moneda as cuenta_moneda,
       p.nombre as registrado_por_nombre,
       x.nombre as anulado_por_nombre,
       a.tipo_tasa
  from public.gastos_por_pagar_abonos a
  join public.gastos_por_pagar c on c.id = a.cuenta_id
  left join public.perfiles p on p.id = a.registrado_por
  left join public.perfiles x on x.id = a.anulado_por;

-- ─────────────────────────────── helpers de tasa ────────────────────────────

create or replace function private.validar_tipo_tasa_por_pagar(
  p_tipo_tasa text,
  p_tasa_manual numeric
)
returns void
language plpgsql
immutable
security definer
set search_path = ''
as $$
begin
  if coalesce(p_tipo_tasa, '') not in ('USD_BCV', 'EUR_BCV', 'USDT_BINANCE', 'MANUAL') then
    raise exception 'El tipo de tasa debe ser USD_BCV, EUR_BCV, USDT_BINANCE o MANUAL.'
      using errcode = '22023';
  end if;
  if p_tipo_tasa = 'MANUAL' and (p_tasa_manual is null or p_tasa_manual <= 0) then
    raise exception 'Cuando la tasa es manual, debe indicar un valor mayor que cero.'
      using errcode = '22023';
  end if;
end;
$$;

create or replace function private.resolver_tasa_por_pagar(
  p_tipo_tasa text,
  p_fecha date,
  p_tasa_manual numeric default null
)
returns numeric
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_tasa numeric;
begin
  if p_tipo_tasa = 'MANUAL' then
    return p_tasa_manual;
  end if;

  if p_tipo_tasa = 'EUR_BCV' then
    select t.tasa into v_tasa from public.obtener_tasa('EUR', 'VES', p_fecha, 'BCV') t;
    if v_tasa is null or v_tasa <= 0 then
      select tc.tasa into v_tasa
        from public.tasas_cambio tc
       where tc.moneda_origen = 'EUR'
         and tc.moneda_destino = 'VES'
         and tc.fecha <= p_fecha
       order by tc.fecha desc, tc.id desc
       limit 1;
    end if;
    return coalesce(v_tasa, p_tasa_manual);
  end if;

  if p_tipo_tasa = 'USDT_BINANCE' then
    select tc.tasa into v_tasa
      from public.tasas_cambio tc
     where tc.moneda_origen in ('USDT', 'UST')
       and tc.moneda_destino = 'VES'
       and tc.fecha <= p_fecha
     order by tc.fecha desc, tc.id desc
     limit 1;
    return coalesce(v_tasa, p_tasa_manual);
  end if;

  -- USD_BCV (por defecto)
  select t.tasa into v_tasa from public.obtener_tasa('USD', 'VES', p_fecha, 'BCV') t;
  return coalesce(v_tasa, p_tasa_manual);
end;
$$;

-- ─────────────────────────────── RPCs actualizadas ──────────────────────────
-- Se eliminan las firmas viejas para evitar sobrecargas ambiguas en PostgREST.

drop function if exists public.registrar_cuenta_por_pagar(date, text, text, text, numeric, boolean, text, date, text);
drop function if exists public.editar_cuenta_por_pagar(bigint, date, text, text, text, numeric, boolean, text, date, text);
drop function if exists public.abonar_cuenta_por_pagar(bigint, date, text, numeric, text, text);

create or replace function public.registrar_cuenta_por_pagar(
  p_fecha          date,
  p_proveedor      text,
  p_descripcion    text,
  p_moneda         text,
  p_monto          numeric,
  p_sin_factura    boolean default false,
  p_numero_factura text default null,
  p_vence          date default null,
  p_observacion    text default null,
  p_tipo_tasa      text default 'USD_BCV',
  p_tasa_manual    numeric default null
)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_numero text;
  v_tipo   text := coalesce(nullif(btrim(coalesce(p_tipo_tasa, '')), ''), 'USD_BCV');
  v_manual numeric := case when v_tipo = 'MANUAL' then p_tasa_manual else null end;
begin
  perform private.exigir_control_por_pagar();
  perform private.validar_cuenta_por_pagar(p_fecha, p_proveedor, p_descripcion, p_moneda, p_monto, p_vence);
  perform private.validar_tipo_tasa_por_pagar(v_tipo, v_manual);

  v_numero := private.siguiente_numero('CXP');

  insert into public.gastos_por_pagar
    (numero, fecha, proveedor, numero_factura, sin_factura, descripcion,
     moneda, monto, vence, observacion, tipo_tasa, tasa_manual, registrado_por)
  values
    (v_numero, p_fecha, btrim(p_proveedor),
     case when coalesce(p_sin_factura, false) then null else nullif(btrim(coalesce(p_numero_factura, '')), '') end,
     coalesce(p_sin_factura, false), btrim(p_descripcion),
     p_moneda, round(p_monto, 2), p_vence, nullif(btrim(coalesce(p_observacion, '')), ''),
     v_tipo, v_manual, (select auth.uid()));

  return v_numero;
end;
$$;

create or replace function public.editar_cuenta_por_pagar(
  p_id             bigint,
  p_fecha          date,
  p_proveedor      text,
  p_descripcion    text,
  p_moneda         text,
  p_monto          numeric,
  p_sin_factura    boolean default false,
  p_numero_factura text default null,
  p_vence          date default null,
  p_observacion    text default null,
  p_tipo_tasa      text default 'USD_BCV',
  p_tasa_manual    numeric default null
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_actual public.gastos_por_pagar;
  v_tipo   text := coalesce(nullif(btrim(coalesce(p_tipo_tasa, '')), ''), 'USD_BCV');
  v_manual numeric := case when v_tipo = 'MANUAL' then p_tasa_manual else null end;
begin
  perform private.exigir_control_por_pagar();
  perform private.validar_cuenta_por_pagar(p_fecha, p_proveedor, p_descripcion, p_moneda, p_monto, p_vence);
  perform private.validar_tipo_tasa_por_pagar(v_tipo, v_manual);

  select * into v_actual from public.gastos_por_pagar where id = p_id for update;
  if v_actual.id is null then
    raise exception 'No existe esa cuenta por pagar.' using errcode = 'P0002';
  end if;
  if v_actual.anulada_en is not null then
    raise exception 'Esa cuenta está anulada: no se corrige.' using errcode = '55000';
  end if;
  if exists (select 1 from public.gastos_por_pagar_abonos where cuenta_id = p_id and anulado_en is null) then
    raise exception 'Esa cuenta ya tiene abonos: no se corrige.'
      using errcode = '55000',
            hint = 'Anule primero los abonos, o use el selector de tasa si solo desea cambiar la tasa de referencia.';
  end if;

  update public.gastos_por_pagar
     set fecha = p_fecha,
         proveedor = btrim(p_proveedor),
         numero_factura = case when coalesce(p_sin_factura, false) then null
                               else nullif(btrim(coalesce(p_numero_factura, '')), '') end,
         sin_factura = coalesce(p_sin_factura, false),
         descripcion = btrim(p_descripcion),
         moneda = p_moneda,
         monto = round(p_monto, 2),
         vence = p_vence,
         observacion = nullif(btrim(coalesce(p_observacion, '')), ''),
         tipo_tasa = v_tipo,
         tasa_manual = v_manual,
         actualizado_por = (select auth.uid()),
         actualizado_en = now()
   where id = p_id;
end;
$$;

-- Cambiar la tasa de referencia de cualquier cuenta vigente (incluso si ya tiene abonos).
create or replace function public.cambiar_tasa_cuenta_por_pagar(
  p_id          bigint,
  p_tipo_tasa   text,
  p_tasa_manual numeric default null
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_actual public.gastos_por_pagar;
  v_tipo   text := coalesce(nullif(btrim(coalesce(p_tipo_tasa, '')), ''), 'USD_BCV');
  v_manual numeric := case when v_tipo = 'MANUAL' then p_tasa_manual else null end;
begin
  perform private.exigir_control_por_pagar();
  perform private.validar_tipo_tasa_por_pagar(v_tipo, v_manual);

  select * into v_actual from public.gastos_por_pagar where id = p_id for update;
  if v_actual.id is null then
    raise exception 'No existe esa cuenta por pagar.' using errcode = 'P0002';
  end if;
  if v_actual.anulada_en is not null then
    raise exception 'Esa cuenta está anulada: no se cambia su tasa.' using errcode = '55000';
  end if;

  update public.gastos_por_pagar
     set tipo_tasa = v_tipo,
         tasa_manual = v_manual,
         actualizado_por = (select auth.uid()),
         actualizado_en = now()
   where id = p_id;
end;
$$;

create or replace function public.abonar_cuenta_por_pagar(
  p_cuenta_id   bigint,
  p_fecha       date,
  p_moneda      text,
  p_monto       numeric,
  p_referencia  text default null,
  p_nota        text default null,
  p_tipo_tasa   text default null,
  p_tasa_manual numeric default null
)
returns bigint
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_cuenta    public.gastos_por_pagar;
  v_saldo     numeric;
  v_tipo_tasa text;
  v_tasa      numeric;
  v_en_cta    numeric;
  v_id        bigint;
begin
  perform private.exigir_control_por_pagar();

  select * into v_cuenta from public.gastos_por_pagar where id = p_cuenta_id for update;
  if v_cuenta.id is null then
    raise exception 'No existe esa cuenta por pagar.' using errcode = 'P0002';
  end if;
  if v_cuenta.anulada_en is not null then
    raise exception 'Esa cuenta está anulada: no se le abona.' using errcode = '55000';
  end if;
  if p_fecha is null then
    raise exception 'Falta la fecha del abono.' using errcode = '22023';
  end if;
  if p_fecha > private.hoy_aqui() then
    raise exception 'El abono no puede ser de mañana en adelante.' using errcode = '22023';
  end if;
  if coalesce(p_moneda, '') not in ('VES', 'USD') then
    raise exception 'El abono tiene que ser en bolívares o en dólares.' using errcode = '22023';
  end if;
  if p_monto is null or p_monto <= 0 then
    raise exception 'El abono tiene que ser mayor que cero.' using errcode = '22023';
  end if;

  v_tipo_tasa := coalesce(nullif(btrim(coalesce(p_tipo_tasa, '')), ''), v_cuenta.tipo_tasa, 'USD_BCV');
  perform private.validar_tipo_tasa_por_pagar(
    v_tipo_tasa,
    case when v_tipo_tasa = 'MANUAL' then coalesce(p_tasa_manual, v_cuenta.tasa_manual) else p_tasa_manual end
  );

  v_tasa := private.resolver_tasa_por_pagar(
    v_tipo_tasa,
    p_fecha,
    case when v_tipo_tasa = 'MANUAL' then coalesce(p_tasa_manual, v_cuenta.tasa_manual) else p_tasa_manual end
  );

  if p_moneda = v_cuenta.moneda then
    v_en_cta := round(p_monto, 2);
  else
    if v_tasa is null or v_tasa <= 0 then
      raise exception 'No hay tasa (%) disponible para el % con que convertir el abono.',
        v_tipo_tasa, to_char(p_fecha, 'DD/MM/YYYY')
        using errcode = '22023',
              hint = 'Registre la tasa en Tasas de cambio, use tasa manual o abone en la moneda de la deuda.';
    end if;
    v_en_cta := case when v_cuenta.moneda = 'USD' then round(p_monto / v_tasa, 2)
                     else round(p_monto * v_tasa, 2) end;
    if v_en_cta <= 0 then
      raise exception 'El abono es demasiado pequeño para convertirlo.' using errcode = '22023';
    end if;
  end if;

  select v_cuenta.monto - coalesce(sum(a.monto_en_moneda_cuenta), 0) into v_saldo
    from public.gastos_por_pagar_abonos a
   where a.cuenta_id = p_cuenta_id and a.anulado_en is null;

  if v_saldo <= 0.01 then
    raise exception 'Esa cuenta ya está pagada.' using errcode = '55000';
  end if;
  if v_en_cta > v_saldo + 0.01 then
    raise exception 'El abono pasa de lo que se debe: el saldo es % %.',
      translate(to_char(v_saldo, 'FM999,999,999,990.00'), ',.', '.,'),
      case when v_cuenta.moneda = 'USD' then '$' else 'Bs' end
      using errcode = '22023';
  end if;
  if v_en_cta > v_saldo then
    v_en_cta := v_saldo;
  end if;

  insert into public.gastos_por_pagar_abonos
    (cuenta_id, fecha, moneda, monto, tasa, tipo_tasa, monto_en_moneda_cuenta, referencia, nota, registrado_por)
  values
    (p_cuenta_id, p_fecha, p_moneda, round(p_monto, 2), v_tasa, v_tipo_tasa, v_en_cta,
     nullif(btrim(coalesce(p_referencia, '')), ''), nullif(btrim(coalesce(p_nota, '')), ''),
     (select auth.uid()))
  returning id into v_id;

  return v_id;
end;
$$;

-- ─────────────────────────────── permisos ───────────────────────────────────

revoke all on function private.validar_tipo_tasa_por_pagar(text, numeric) from public, anon;
revoke all on function private.resolver_tasa_por_pagar(text, date, numeric) from public, anon;
revoke all on function public.registrar_cuenta_por_pagar(date, text, text, text, numeric, boolean, text, date, text, text, numeric) from public, anon;
revoke all on function public.editar_cuenta_por_pagar(bigint, date, text, text, text, numeric, boolean, text, date, text, text, numeric) from public, anon;
revoke all on function public.cambiar_tasa_cuenta_por_pagar(bigint, text, numeric) from public, anon;
revoke all on function public.abonar_cuenta_por_pagar(bigint, date, text, numeric, text, text, text, numeric) from public, anon;

grant execute on function public.registrar_cuenta_por_pagar(date, text, text, text, numeric, boolean, text, date, text, text, numeric) to authenticated;
grant execute on function public.editar_cuenta_por_pagar(bigint, date, text, text, text, numeric, boolean, text, date, text, text, numeric) to authenticated;
grant execute on function public.cambiar_tasa_cuenta_por_pagar(bigint, text, numeric) to authenticated;
grant execute on function public.abonar_cuenta_por_pagar(bigint, date, text, numeric, text, text, text, numeric) to authenticated;

-- ─────────────────────────────── carga inicial organizada ───────────────────
-- Carga idempotente de las 7 cuentas pendientes del 28/11/2026 + 2 abonos
-- históricos del Payloder 980.

do $$
declare
  v_autor     uuid;
  v_cta_980   bigint;
begin
  select c.usuario_id into v_autor
    from public.gastos_por_pagar_controladores c
    join public.perfiles p on p.id = c.usuario_id
   where c.activo and p.activo
   order by case when c.usuario_id = '2259cd4e-08ec-4f56-83fa-18db6ae0b70b' then 0 else 1 end, c.asignado_en
   limit 1;

  if v_autor is null then
    select id into v_autor from public.perfiles where activo order by creado_en limit 1;
  end if;

  if v_autor is null then
    return;
  end if;

  -- 1. RUSSO MILLAN — Viajes de acarreos internos (175 viajes x $15)
  if not exists (
    select 1 from public.gastos_por_pagar
     where anulada_en is null and proveedor = 'RUSSO MILLAN' and monto = 2625.00
  ) then
    insert into public.gastos_por_pagar
      (numero, fecha, proveedor, sin_factura, descripcion, moneda, monto, observacion, tipo_tasa, registrado_por)
    values (
      private.siguiente_numero('CXP'),
      date '2026-11-28',
      'RUSSO MILLAN',
      true,
      'VIAJES DE ACARREOS INTERNOS — 175 VIAJES A $15,00 C/U',
      'USD',
      2625.00,
      'CARGA INICIAL SEGÚN REPORTE DE CUENTAS PENDIENTES POR PAGAR DEL 28/11/2026',
      'USD_BCV',
      v_autor
    );
  end if;

  -- 2. Corporación The Iron de Venezuela, C.A. — Mangueras hidráulicas Articulado y Doosan
  if not exists (
    select 1 from public.gastos_por_pagar
     where anulada_en is null and proveedor = 'CORPORACIÓN THE IRON DE VENEZUELA, C.A.' and monto = 1538.37
  ) then
    insert into public.gastos_por_pagar
      (numero, fecha, proveedor, sin_factura, descripcion, moneda, monto, observacion, tipo_tasa, registrado_por)
    values (
      private.siguiente_numero('CXP'),
      date '2026-11-28',
      'CORPORACIÓN THE IRON DE VENEZUELA, C.A.',
      true,
      '5 MANGUERAS HIDRÁULICAS (1.76M 1 1/4" + 4 FERRULES; 2.28M 3/4" R4 + 2 FLANGE 90° CON O-RING; 1.05M 1/4" R1 + 2 FERRULES; 2.55M 1/2" R4; 1.57M 1/2" R2) — ARTICULADO Y DOOSAN',
      'USD',
      1538.37,
      'FABRICACIÓN Y SUMINISTRO DE MANGUERAS HIDRÁULICAS UTILIZADAS PARA EL ARTICULADO Y EL DOOSAN',
      'USD_BCV',
      v_autor
    );
  end if;

  -- 3A. CARLOS EMILIO — Mano de obra Payloder 980 Caterpillar ($4.600 con 2 abonos = $3.100 saldo)
  select id into v_cta_980
    from public.gastos_por_pagar
   where anulada_en is null and proveedor = 'CARLOS EMILIO' and monto = 4600.00
   limit 1;

  if v_cta_980 is null then
    insert into public.gastos_por_pagar
      (numero, fecha, proveedor, sin_factura, descripcion, moneda, monto, observacion, tipo_tasa, registrado_por)
    values (
      private.siguiente_numero('CXP'),
      date '2026-11-07',
      'CARLOS EMILIO',
      true,
      'MANO DE OBRA PAYLODER 980 CATERPILLAR: ARMAR MOTOR ($2.100,00) · MANTENIMIENTO DE INYECTORES ($2.000,00) · MANTENIMIENTO DE CÁMARA ($500,00)',
      'USD',
      4600.00,
      'MANO DE OBRA TERMINADA PAYLODER 980 SEGÚN REPORTE DEL 28/11/2026. INCLUYE 2 ABONOS REALIZADOS POR $1.500,00; RESTA $3.100,00',
      'USD_BCV',
      v_autor
    )
    returning id into v_cta_980;

    insert into public.gastos_por_pagar_abonos
      (cuenta_id, fecha, moneda, monto, tasa, tipo_tasa, monto_en_moneda_cuenta, referencia, nota, registrado_por)
    values
      (v_cta_980, date '2026-11-07', 'VES', 448765.00, 897.530000, 'USD_BCV', 500.00,
       'ABONO-07-11', 'ABONO 1 — ARMAR MOTOR PAYLODER 980', v_autor),
      (v_cta_980, date '2026-11-12', 'VES', 904440.00, 904.440000, 'USD_BCV', 1000.00,
       'ABONO-12-11', 'ABONO 2 — ARMAR MOTOR PAYLODER 980', v_autor);
  end if;

  -- 3B. CARLOS EMILIO — Mano de obra TERMINADA Payloder 966D Caterpillar ($550)
  if not exists (
    select 1 from public.gastos_por_pagar
     where anulada_en is null and proveedor = 'CARLOS EMILIO' and monto = 550.00
  ) then
    insert into public.gastos_por_pagar
      (numero, fecha, proveedor, sin_factura, descripcion, moneda, monto, observacion, tipo_tasa, registrado_por)
    values (
      private.siguiente_numero('CXP'),
      date '2026-11-28',
      'CARLOS EMILIO',
      true,
      'MANO DE OBRA TERMINADA PAYLODER 966D CATERPILLAR: MANTENIMIENTO Y CAMBIO DE EMPACADURA DE TURBO ($200,00) · INYECTORES DE QUINTO ($350,00)',
      'USD',
      550.00,
      'MANO DE OBRA TERMINADA POR CANCELAR DEL PAYLODER 966D SEGÚN REPORTE DEL 28/11/2026',
      'USD_BCV',
      v_autor
    );
  end if;

  -- 3C. CARLOS EMILIO — Mano de obra EN PROCESO (sin terminar) Payloder 966D Caterpillar ($2.150)
  if not exists (
    select 1 from public.gastos_por_pagar
     where anulada_en is null and proveedor = 'CARLOS EMILIO' and monto = 2150.00
  ) then
    insert into public.gastos_por_pagar
      (numero, fecha, proveedor, sin_factura, descripcion, moneda, monto, observacion, tipo_tasa, registrado_por)
    values (
      private.siguiente_numero('CXP'),
      date '2026-11-28',
      'CARLOS EMILIO',
      true,
      'MANO DE OBRA EN PROCESO (SIN TERMINAR) PAYLODER 966D CATERPILLAR: BRAZO DE DIRECCIÓN ($450,00) · CAMBIO DE EMPACADURA ($1.200,00) · MANT. BOMBA HIDRÁULICA ($400,00) · ESTOPERA CAJA ($100,00)',
      'USD',
      2150.00,
      'TRABAJOS EN CURSO DEL PAYLODER 966D — PENDIENTES DE CULMINACIÓN SEGÚN REPORTE DEL 28/11/2026',
      'USD_BCV',
      v_autor
    );
  end if;

  -- 4. CARLOS EMILIO — Repuestos Payloder 966D ($2.412,80 a Euro BCV)
  if not exists (
    select 1 from public.gastos_por_pagar
     where anulada_en is null and proveedor = 'CARLOS EMILIO' and monto = 2412.80
  ) then
    insert into public.gastos_por_pagar
      (numero, fecha, proveedor, sin_factura, descripcion, moneda, monto, observacion, tipo_tasa, registrado_por)
    values (
      private.siguiente_numero('CXP'),
      date '2026-11-28',
      'CARLOS EMILIO',
      true,
      'REPUESTOS PARA PAYLODER 966D: KIT EMPACADURA · CRUCETAS · ESTOPERA DE LA CAJA · ESTOPERA DE LOS BRAZOS DE DIRECCIÓN',
      'USD',
      2412.80,
      'VALORADO A TASA EURO BCV (REF. REPORTE: BS 2.453.490,65)',
      'EUR_BCV',
      v_autor
    );
  end if;

  -- 5. VICENTE — Módulo ECM Doosan (500 USDT Binance)
  if not exists (
    select 1 from public.gastos_por_pagar
     where anulada_en is null and proveedor = 'VICENTE' and monto = 500.00
  ) then
    insert into public.gastos_por_pagar
      (numero, fecha, proveedor, sin_factura, descripcion, moneda, monto, observacion, tipo_tasa, registrado_por)
    values (
      private.siguiente_numero('CXP'),
      date '2026-11-28',
      'VICENTE',
      true,
      'MÓDULO ECM DOOSAN (COMPUTADORA)',
      'USD',
      500.00,
      'SE DEBE A BINANCE · ID BINANCE: 1276989529',
      'USDT_BINANCE',
      v_autor
    );
  end if;
end $$;
