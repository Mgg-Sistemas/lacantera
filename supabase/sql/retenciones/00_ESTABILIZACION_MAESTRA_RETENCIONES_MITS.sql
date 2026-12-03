-- ============================================================================
-- SCRIPT MAESTRO DE ESTABILIZACIÓN DEFINITIVA: MÓDULO DE RETENCIONES FISCALES
-- EMPRESA: MINERIA INTERNACIONAL TS, C.A. (RIF: J-50209170-0)
-- ARCHIVO: 00_ESTABILIZACION_MAESTRA_RETENCIONES_MITS.sql
--
-- OBJETIVO:
-- Unificar, corregir y estabilizar todas las dependencias necesarias en la base de datos
-- de La Cantera para que el sistema web pueda generar retenciones por pantalla
-- inmediatamente sin errores de columnas, funciones RPC inexistentes o tipos incompatibles.
--
-- SEGURIDAD:
-- Transaccional (BEGIN...COMMIT), 100% idempotente (IF NOT EXISTS / CREATE OR REPLACE),
-- no destructivo para datos existentes de compras, proveedores o tesorería.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. TABLA GLOBAL public.config Y PARÁMETROS FISCALES DE MINERÍA INTERNACIONAL TS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.config (
    key text PRIMARY KEY,
    value jsonb NOT NULL,
    updated_at timestamptz DEFAULT now(),
    updated_by text
);

ALTER TABLE public.config ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();
ALTER TABLE public.config ADD COLUMN IF NOT EXISTS updated_by text;

INSERT INTO public.config (key, value, updated_at, updated_by)
VALUES (
    'retenciones.parametros',
    jsonb_build_object(
        'empresa_nombre', 'MINERIA INTERNACIONAL TS, C.A.',
        'empresa_rif', 'J-50209170-0',
        'empresa_domicilio', 'Sector La Cantera, Municipio Piar, Estado Bolívar, Venezuela',
        'empresa_municipio', 'Piar',
        'empresa_estado', 'Bolívar',
        'empresa_email', 'contacto@mineriainternacionalts.com',
        'empresa_telefono', '+58 424-9349731',
        'valor_ut', 43,
        'alicuota_iva', 16,
        'pct_iva_general', 75,
        'pct_iva_especial', 100,
        'pct_igtf', 3,
        'es_agente_retencion_iva', true,
        'es_contribuyente_especial', true,
        'retiene_islr', true,
        'retiene_municipal', true,
        'imprimir_original_y_copia', true,
        'incluir_logo', true,
        'incluir_firma', true,
        'incluir_sello', true,
        'incluir_qr', true,
        'buzon_activo', true
    ),
    now(),
    'Estabilización Maestra MITS'
)
ON CONFLICT (key) DO UPDATE SET
    value = EXCLUDED.value,
    updated_at = now();

-- ----------------------------------------------------------------------------
-- 2. COMPATIBILIDAD EN TABLA public.proveedores (ESQUEMA LA CANTERA)
-- ----------------------------------------------------------------------------
ALTER TABLE public.proveedores
    ADD COLUMN IF NOT EXISTS razon_social text,
    ADD COLUMN IF NOT EXISTS tipo_persona text DEFAULT 'PJD',
    ADD COLUMN IF NOT EXISTS actividad_economica text,
    ADD COLUMN IF NOT EXISTS numero_administracion text;

-- Sincronizar razon_social con nombre si viene vacía
UPDATE public.proveedores
SET razon_social = nombre
WHERE (razon_social IS NULL OR razon_social = '') AND nombre IS NOT NULL;

-- ----------------------------------------------------------------------------
-- 3. TABLAS AUXILIARES DE COMPRAS PARA EVITAR FALLOS DE CLAVES FORÁNEAS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.compras_directas (
    id bigint PRIMARY KEY,
    codigo text,
    proveedor_id bigint,
    moneda text DEFAULT 'USD',
    total numeric(14,2) DEFAULT 0,
    created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.servicios_directos (
    id bigint PRIMARY KEY,
    codigo text,
    proveedor_id bigint,
    moneda text DEFAULT 'USD',
    total numeric(14,2) DEFAULT 0,
    created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.adjuntos_directos (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    modulo text,
    path text,
    es_factura boolean DEFAULT true,
    created_at timestamptz DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 4. TABLA CABECERA: public.retencion_documentos (REQUERIDA POR EL FRONTEND)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.retencion_documentos (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    rol text NOT NULL DEFAULT 'practicada' CHECK (rol IN ('practicada', 'recibida', 'sufrida')),
    tipo_documento text NOT NULL DEFAULT 'factura' CHECK (tipo_documento IN ('factura', 'nota_debito', 'nota_credito')),
    documento_afectado_id uuid,
    factura_afectada_nro text,
    proveedor_id bigint,
    rif text,
    razon_social text,
    sujeto text DEFAULT 'pj_domiciliada',
    factura_nro text NOT NULL,
    factura_control text,
    factura_fecha date NOT NULL DEFAULT current_date,
    factura_total numeric(14,2) NOT NULL DEFAULT 0,
    exento numeric(14,2) DEFAULT 0,
    iva_alicuota numeric(5,2),
    iva_monto numeric(14,2),
    moneda text NOT NULL DEFAULT 'USD',
    tasa numeric(18,6) DEFAULT 1,
    orden_id bigint,
    compra_directa_id bigint,
    servicio_directo_id bigint,
    operacion text,
    concepto text,
    nota text,
    actor text,
    actor_name text,
    empresa_id text DEFAULT 'empresa-mits',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.retencion_documentos
    ADD COLUMN IF NOT EXISTS rol text NOT NULL DEFAULT 'practicada',
    ADD COLUMN IF NOT EXISTS tipo_documento text NOT NULL DEFAULT 'factura',
    ADD COLUMN IF NOT EXISTS documento_afectado_id uuid,
    ADD COLUMN IF NOT EXISTS factura_afectada_nro text,
    ADD COLUMN IF NOT EXISTS proveedor_id bigint,
    ADD COLUMN IF NOT EXISTS rif text,
    ADD COLUMN IF NOT EXISTS razon_social text,
    ADD COLUMN IF NOT EXISTS sujeto text DEFAULT 'pj_domiciliada',
    ADD COLUMN IF NOT EXISTS factura_nro text,
    ADD COLUMN IF NOT EXISTS factura_control text,
    ADD COLUMN IF NOT EXISTS factura_fecha date DEFAULT current_date,
    ADD COLUMN IF NOT EXISTS factura_total numeric(14,2) DEFAULT 0,
    ADD COLUMN IF NOT EXISTS exento numeric(14,2) DEFAULT 0,
    ADD COLUMN IF NOT EXISTS iva_alicuota numeric(5,2),
    ADD COLUMN IF NOT EXISTS iva_monto numeric(14,2),
    ADD COLUMN IF NOT EXISTS moneda text DEFAULT 'USD',
    ADD COLUMN IF NOT EXISTS tasa numeric(18,6) DEFAULT 1,
    ADD COLUMN IF NOT EXISTS orden_id bigint,
    ADD COLUMN IF NOT EXISTS compra_directa_id bigint,
    ADD COLUMN IF NOT EXISTS servicio_directo_id bigint,
    ADD COLUMN IF NOT EXISTS operacion text,
    ADD COLUMN IF NOT EXISTS concepto text,
    ADD COLUMN IF NOT EXISTS nota text,
    ADD COLUMN IF NOT EXISTS actor text,
    ADD COLUMN IF NOT EXISTS actor_name text,
    ADD COLUMN IF NOT EXISTS empresa_id text DEFAULT 'empresa-mits',
    ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now(),
    ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

-- ----------------------------------------------------------------------------
-- 5. TABLA PRINCIPAL DE LÍNEAS DE RETENCIÓN: public.retenciones
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.retenciones (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    documento_id uuid REFERENCES public.retencion_documentos(id) ON DELETE CASCADE,
    numero bigint,
    numero_comprobante text,
    comprobante_nro text,
    comprobante_periodo text,
    periodo text,
    comprobante_fecha date,
    fecha_emision date DEFAULT current_date,
    fecha date DEFAULT current_date,
    fecha_entrega date,
    tipo text NOT NULL DEFAULT 'islr',
    tipo_impuesto text NOT NULL DEFAULT 'ISLR',
    estado text NOT NULL DEFAULT 'registrada',
    rol text NOT NULL DEFAULT 'practicada',
    proveedor_id bigint,
    contraparte_nombre text,
    proveedor_nombre text,
    contraparte_rif text,
    proveedor_rif text,
    sujeto text,
    orden_id bigint,
    orden_numero text,
    factura_nro text,
    factura_numero text,
    factura_control text,
    factura_fecha date,
    factura_total numeric(14,2) DEFAULT 0,
    total_factura numeric(14,2) DEFAULT 0,
    base_imponible numeric(14,2) DEFAULT 0,
    base numeric(14,2) DEFAULT 0,
    porcentaje numeric(5,2) NOT NULL DEFAULT 0,
    alicuota_pct numeric(5,2) DEFAULT 0,
    sustraendo numeric(14,2) DEFAULT 0,
    monto numeric(14,2) NOT NULL DEFAULT 0,
    monto_retenido numeric(14,2) DEFAULT 0,
    impuesto_causado numeric(14,2) DEFAULT 0,
    monto_sin_derecho_credito_iva numeric(14,2) DEFAULT 0,
    iva_alicuota numeric(5,2),
    iva_monto numeric(14,2),
    moneda text NOT NULL DEFAULT 'USD',
    tasa numeric(18,6) DEFAULT 1,
    base_bs numeric(14,2),
    monto_bs numeric(14,2),
    monto_retenido_bs numeric(14,2),
    monto_usd numeric(14,2),
    monto_retenido_usd numeric(14,2),
    concepto_codigo text,
    concepto_islr_codigo text,
    concepto text,
    concepto_islr_nombre text,
    municipio text,
    descripcion text,
    observacion text,
    quincena smallint,
    comprobante_path text,
    comprobante_nombre text,
    empresa_id text DEFAULT 'empresa-mits',
    valor_ut numeric(14,2) DEFAULT 43,
    anulada_motivo text,
    anulada_por text,
    anulada_en timestamptz,
    declarada_at timestamptz,
    declarada_por text,
    actor text,
    actor_name text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

-- Asegurar columnas necesarias en public.retenciones de manera idempotente
ALTER TABLE public.retenciones
    ADD COLUMN IF NOT EXISTS documento_id uuid,
    ADD COLUMN IF NOT EXISTS numero bigint,
    ADD COLUMN IF NOT EXISTS numero_comprobante text,
    ADD COLUMN IF NOT EXISTS comprobante_nro text,
    ADD COLUMN IF NOT EXISTS comprobante_periodo text,
    ADD COLUMN IF NOT EXISTS periodo text,
    ADD COLUMN IF NOT EXISTS comprobante_fecha date,
    ADD COLUMN IF NOT EXISTS fecha_emision date DEFAULT current_date,
    ADD COLUMN IF NOT EXISTS fecha date DEFAULT current_date,
    ADD COLUMN IF NOT EXISTS fecha_entrega date,
    ADD COLUMN IF NOT EXISTS tipo text DEFAULT 'islr',
    ADD COLUMN IF NOT EXISTS tipo_impuesto text DEFAULT 'ISLR',
    ADD COLUMN IF NOT EXISTS estado text DEFAULT 'registrada',
    ADD COLUMN IF NOT EXISTS rol text DEFAULT 'practicada',
    ADD COLUMN IF NOT EXISTS proveedor_id bigint,
    ADD COLUMN IF NOT EXISTS contraparte_nombre text,
    ADD COLUMN IF NOT EXISTS proveedor_nombre text,
    ADD COLUMN IF NOT EXISTS contraparte_rif text,
    ADD COLUMN IF NOT EXISTS proveedor_rif text,
    ADD COLUMN IF NOT EXISTS sujeto text,
    ADD COLUMN IF NOT EXISTS orden_id bigint,
    ADD COLUMN IF NOT EXISTS orden_numero text,
    ADD COLUMN IF NOT EXISTS factura_nro text,
    ADD COLUMN IF NOT EXISTS factura_numero text,
    ADD COLUMN IF NOT EXISTS factura_control text,
    ADD COLUMN IF NOT EXISTS factura_fecha date,
    ADD COLUMN IF NOT EXISTS factura_total numeric(14,2) DEFAULT 0,
    ADD COLUMN IF NOT EXISTS total_factura numeric(14,2) DEFAULT 0,
    ADD COLUMN IF NOT EXISTS base_imponible numeric(14,2) DEFAULT 0,
    ADD COLUMN IF NOT EXISTS base numeric(14,2) DEFAULT 0,
    ADD COLUMN IF NOT EXISTS porcentaje numeric(5,2) DEFAULT 0,
    ADD COLUMN IF NOT EXISTS alicuota_pct numeric(5,2) DEFAULT 0,
    ADD COLUMN IF NOT EXISTS sustraendo numeric(14,2) DEFAULT 0,
    ADD COLUMN IF NOT EXISTS monto numeric(14,2) DEFAULT 0,
    ADD COLUMN IF NOT EXISTS monto_retenido numeric(14,2) DEFAULT 0,
    ADD COLUMN IF NOT EXISTS impuesto_causado numeric(14,2) DEFAULT 0,
    ADD COLUMN IF NOT EXISTS monto_sin_derecho_credito_iva numeric(14,2) DEFAULT 0,
    ADD COLUMN IF NOT EXISTS iva_alicuota numeric(5,2),
    ADD COLUMN IF NOT EXISTS iva_monto numeric(14,2),
    ADD COLUMN IF NOT EXISTS moneda text DEFAULT 'USD',
    ADD COLUMN IF NOT EXISTS tasa numeric(18,6) DEFAULT 1,
    ADD COLUMN IF NOT EXISTS base_bs numeric(14,2),
    ADD COLUMN IF NOT EXISTS monto_bs numeric(14,2),
    ADD COLUMN IF NOT EXISTS monto_retenido_bs numeric(14,2),
    ADD COLUMN IF NOT EXISTS monto_usd numeric(14,2),
    ADD COLUMN IF NOT EXISTS monto_retenido_usd numeric(14,2),
    ADD COLUMN IF NOT EXISTS concepto_codigo text,
    ADD COLUMN IF NOT EXISTS concepto_islr_codigo text,
    ADD COLUMN IF NOT EXISTS concepto text,
    ADD COLUMN IF NOT EXISTS concepto_islr_nombre text,
    ADD COLUMN IF NOT EXISTS municipio text,
    ADD COLUMN IF NOT EXISTS descripcion text,
    ADD COLUMN IF NOT EXISTS observacion text,
    ADD COLUMN IF NOT EXISTS quincena smallint,
    ADD COLUMN IF NOT EXISTS comprobante_path text,
    ADD COLUMN IF NOT EXISTS comprobante_nombre text,
    ADD COLUMN IF NOT EXISTS empresa_id text DEFAULT 'empresa-mits',
    ADD COLUMN IF NOT EXISTS valor_ut numeric(14,2) DEFAULT 43,
    ADD COLUMN IF NOT EXISTS anulada_motivo text,
    ADD COLUMN IF NOT EXISTS anulada_por text,
    ADD COLUMN IF NOT EXISTS anulada_en timestamptz,
    ADD COLUMN IF NOT EXISTS declarada_at timestamptz,
    ADD COLUMN IF NOT EXISTS declarada_por text,
    ADD COLUMN IF NOT EXISTS actor text,
    ADD COLUMN IF NOT EXISTS actor_name text,
    ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now(),
    ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

-- Secuencia numérica única para retenciones
CREATE SEQUENCE IF NOT EXISTS public.retenciones_numero_seq;
ALTER TABLE public.retenciones ALTER COLUMN numero SET DEFAULT nextval('public.retenciones_numero_seq');

-- ----------------------------------------------------------------------------
-- 6. TABLAS DE RELACIONES Y AUDITORÍA DE DOCUMENTOS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.retencion_documento_origenes (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    documento_id uuid NOT NULL REFERENCES public.retencion_documentos(id) ON DELETE CASCADE,
    orden_id bigint,
    compra_directa_id bigint,
    servicio_directo_id bigint,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.retencion_decisiones (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    documento_id uuid NOT NULL REFERENCES public.retencion_documentos(id) ON DELETE CASCADE,
    impuesto_clave text NOT NULL,
    decision text NOT NULL CHECK (decision IN ('aplica', 'no_aplica')),
    motivo text,
    actor text,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (documento_id, impuesto_clave)
);

CREATE TABLE IF NOT EXISTS public.retencion_empresas_receptoras (
    id text PRIMARY KEY,
    clave text NOT NULL UNIQUE,
    nombre text NOT NULL,
    rif text NOT NULL,
    municipio text DEFAULT 'Piar',
    estado text DEFAULT 'Bolívar',
    es_principal boolean DEFAULT false,
    activa boolean DEFAULT true,
    created_at timestamptz DEFAULT now()
);

-- Asegurar columnas si la tabla ya existía de scripts previos (04/05)
ALTER TABLE public.retencion_empresas_receptoras
    ADD COLUMN IF NOT EXISTS municipio text DEFAULT 'Piar',
    ADD COLUMN IF NOT EXISTS estado text DEFAULT 'Bolívar',
    ADD COLUMN IF NOT EXISTS es_principal boolean DEFAULT false,
    ADD COLUMN IF NOT EXISTS activa boolean DEFAULT true,
    ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();

INSERT INTO public.retencion_empresas_receptoras (id, clave, nombre, rif, municipio, estado, es_principal, activa)
VALUES ('empresa-mits', 'MITS', 'MINERIA INTERNACIONAL TS, C.A.', 'J-50209170-0', 'Piar', 'Bolívar', true, true)
ON CONFLICT (id) DO UPDATE SET
    nombre = EXCLUDED.nombre,
    rif = EXCLUDED.rif,
    es_principal = true,
    activa = true;

-- ----------------------------------------------------------------------------
-- 7. CATÁLOGO DE IMPUESTOS Y FUNCIÓN DE PRÁCTICA
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.retencion_impuestos (
    clave text PRIMARY KEY,
    nombre text NOT NULL,
    orden int NOT NULL DEFAULT 1,
    activo boolean NOT NULL DEFAULT true,
    admite_practicada boolean NOT NULL DEFAULT true,
    serie_formato text DEFAULT 'AAAAMM8',
    serie_modo text DEFAULT 'automatica'
);

ALTER TABLE public.retencion_impuestos
    ADD COLUMN IF NOT EXISTS nombre text,
    ADD COLUMN IF NOT EXISTS orden int DEFAULT 1,
    ADD COLUMN IF NOT EXISTS activo boolean DEFAULT true,
    ADD COLUMN IF NOT EXISTS admite_practicada boolean DEFAULT true,
    ADD COLUMN IF NOT EXISTS serie_formato text DEFAULT 'AAAAMM8',
    ADD COLUMN IF NOT EXISTS serie_modo text DEFAULT 'automatica';

INSERT INTO public.retencion_impuestos (clave, nombre, orden, activo, admite_practicada, serie_formato, serie_modo)
VALUES
    ('IVA', 'Impuesto al Valor Agregado', 1, true, true, 'AAAAMM8', 'automatica'),
    ('ISLR', 'Impuesto sobre la Renta', 2, true, true, 'AAAAMM8', 'automatica'),
    ('MUNICIPAL', 'Actividades Económicas (ISAE)', 3, true, true, 'N10', 'automatica')
ON CONFLICT (clave) DO UPDATE SET
    nombre = EXCLUDED.nombre,
    activo = true,
    admite_practicada = true,
    serie_formato = EXCLUDED.serie_formato;

DROP FUNCTION IF EXISTS public.retencion_empresa_practica(text, text, date) CASCADE;
DROP FUNCTION IF EXISTS public.retencion_empresa_practica(text, date) CASCADE;
DROP FUNCTION IF EXISTS public.retencion_empresa_practica(text) CASCADE;

CREATE OR REPLACE FUNCTION public.retencion_empresa_practica(p_empresa text, p_impuesto text, p_fecha date DEFAULT current_date)
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
    SELECT true;
$$;

CREATE OR REPLACE FUNCTION public.retencion_empresa_practica(p_impuesto text, p_fecha date DEFAULT current_date)
RETURNS boolean
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
    -- Minería Internacional TS es Contribuyente Especial y Agente de Retención de IVA e ISLR
    IF upper(coalesce(p_impuesto, '')) IN ('IVA', 'ISLR', 'MUNICIPAL') THEN
        RETURN true;
    END IF;
    RETURN false;
END;
$$;

-- ----------------------------------------------------------------------------
-- 8. VISTA AUTORITATIVA: public.retencion_facturas_resumen (AUDITORÍA FRONTEND)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.retencion_facturas_resumen AS
SELECT
    d.id AS documento_id,
    d.rol,
    d.tipo_documento,
    d.factura_afectada_nro,
    d.factura_nro,
    d.factura_control,
    d.factura_fecha,
    d.factura_total,
    d.exento,
    d.iva_monto,
    d.moneda,
    d.tasa,
    d.proveedor_id,
    coalesce(d.rif, p.rif) AS rif,
    coalesce(d.razon_social, p.nombre, p.razon_social, 'Proveedor #' || coalesce(d.proveedor_id::text, '0')) AS razon_social,
    d.orden_id,
    d.compra_directa_id,
    d.servicio_directo_id,
    d.created_at,
    coalesce(ret.retenido, '{}'::jsonb) AS retenido,
    coalesce(dec.decisiones, '{}'::jsonb) AS decisiones,
    coalesce(pend.pendientes, '{}'::text[]) AS pendientes,
    (d.rol = 'practicada' AND cardinality(coalesce(pend.pendientes, '{}'::text[])) > 0) AS retenible,
    lower(concat_ws(' ', d.factura_nro, d.factura_control, coalesce(d.rif, p.rif), coalesce(d.razon_social, p.nombre, p.razon_social))) AS buscar
FROM public.retencion_documentos d
LEFT JOIN public.proveedores p ON p.id = d.proveedor_id
LEFT JOIN LATERAL (
    SELECT jsonb_object_agg(x.tipo, jsonb_build_object('lineas', x.n, 'monto', x.monto, 'monto_bs', x.monto_bs, 'estados', x.estados)) AS retenido
    FROM (
        SELECT upper(r.tipo) AS tipo, count(*) AS n, sum(r.monto) AS monto, sum(r.monto_bs) AS monto_bs,
               to_jsonb(array_agg(distinct r.estado)) AS estados
        FROM public.retenciones r
        WHERE r.documento_id = d.id AND r.estado <> 'anulada'
        GROUP BY 1
    ) x
) ret ON true
LEFT JOIN LATERAL (
    SELECT jsonb_object_agg(x.impuesto_clave, x.decision) AS decisiones
    FROM public.retencion_decisiones x
    WHERE x.documento_id = d.id
) dec ON true
LEFT JOIN LATERAL (
    SELECT array_agg(i.clave ORDER BY i.orden) AS pendientes
    FROM public.retencion_impuestos i
    WHERE i.activo AND i.admite_practicada
      AND public.retencion_empresa_practica(i.clave, coalesce(d.factura_fecha, d.created_at::date))
      AND NOT EXISTS (SELECT 1 FROM public.retenciones r WHERE r.documento_id = d.id AND upper(r.tipo) = i.clave AND r.estado <> 'anulada')
      AND NOT EXISTS (SELECT 1 FROM public.retencion_decisiones x WHERE x.documento_id = d.id AND x.impuesto_clave = i.clave AND x.decision = 'no_aplica')
) pend ON true;

-- ----------------------------------------------------------------------------
-- 9. FUNCIÓN RPC PRINCIPAL: public.retencion_factura_registrar (INVOCADA POR LA UI)
-- ----------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.retencion_factura_registrar(jsonb, jsonb) CASCADE;
CREATE OR REPLACE FUNCTION public.retencion_factura_registrar(p_factura jsonb, p_lineas jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
    v_doc public.retencion_documentos;
    v_ret public.retenciones;
    v_linea jsonb;
    v_salida_lineas jsonb := '[]'::jsonb;
    v_doc_id uuid;
    v_periodo text;
    v_secuencia bigint;
    v_comp_nro text;
    v_tipo text;
    v_monto numeric;
    v_monto_bs numeric;
    v_base numeric;
    v_base_bs numeric;
    v_tasa numeric;
    v_moneda text;
    v_prov_id bigint;
    v_prov_nombre text;
    v_prov_rif text;
    v_fecha_factura date;
    v_fecha_emision date;
    v_actor text;
    v_orden_id bigint;
BEGIN
    IF jsonb_typeof(p_lineas) IS DISTINCT FROM 'array' OR jsonb_array_length(p_lineas) = 0 THEN
        IF NOT coalesce((p_factura->>'solo_documento')::boolean, false) THEN
            RAISE EXCEPTION USING errcode = 'P0001', message = 'RET_FACTURA_SIN_LINEAS: la factura necesita al menos una línea de retención.';
        END IF;
    END IF;

    v_fecha_factura := coalesce((p_factura->>'factura_fecha')::date, current_date);
    v_fecha_emision := current_date;
    v_periodo := to_char(v_fecha_factura, 'YYYYMM');
    v_moneda := coalesce(nullif(p_factura->>'moneda', ''), 'USD');
    v_tasa := coalesce(nullif((p_factura->>'tasa')::numeric, 0), 1);
    v_actor := coalesce(nullif(auth.jwt()->>'email', ''), current_user);

    -- Resolver proveedor
    IF (p_factura->>'proveedor_id') ~ '^[0-9]+$' THEN
        v_prov_id := (p_factura->>'proveedor_id')::bigint;
        SELECT nombre, rif INTO v_prov_nombre, v_prov_rif FROM public.proveedores WHERE id = v_prov_id;
    END IF;

    v_prov_nombre := coalesce(nullif(btrim(p_factura->>'razon_social'), ''), v_prov_nombre, 'Proveedor por definir');
    v_prov_rif := coalesce(nullif(btrim(p_factura->>'rif'), ''), v_prov_rif, 'J-00000000-0');

    IF (p_factura->>'doc_id') ~ '^[0-9]+$' THEN
        v_orden_id := (p_factura->>'doc_id')::bigint;
    ELSIF (p_factura->>'orden_id') ~ '^[0-9]+$' THEN
        v_orden_id := (p_factura->>'orden_id')::bigint;
    END IF;

    -- 1. Insertar Cabecera en retencion_documentos
    INSERT INTO public.retencion_documentos (
        rol, tipo_documento, documento_afectado_id, factura_afectada_nro,
        proveedor_id, rif, razon_social, sujeto,
        factura_nro, factura_control, factura_fecha, factura_total, exento,
        iva_alicuota, iva_monto, moneda, tasa,
        orden_id, operacion, concepto, nota, actor, actor_name, empresa_id
    ) VALUES (
        coalesce(nullif(p_factura->>'rol', ''), 'practicada'),
        coalesce(nullif(p_factura->>'tipo_documento', ''), 'factura'),
        nullif(p_factura->>'documento_afectado_id', '')::uuid,
        nullif(btrim(p_factura->>'factura_afectada_nro'), ''),
        v_prov_id,
        v_prov_rif,
        v_prov_nombre,
        coalesce(nullif(p_factura->>'sujeto', ''), 'pj_domiciliada'),
        coalesce(nullif(btrim(p_factura->>'factura_nro'), ''), 'S/N'),
        nullif(btrim(p_factura->>'factura_control'), ''),
        v_fecha_factura,
        coalesce(nullif(p_factura->>'factura_total', '')::numeric, 0),
        coalesce(nullif(p_factura->>'exento', '')::numeric, 0),
        nullif(p_factura->>'iva_alicuota', '')::numeric,
        nullif(p_factura->>'iva_monto', '')::numeric,
        v_moneda,
        v_tasa,
        v_orden_id,
        nullif(p_factura->>'operacion', ''),
        nullif(btrim(p_factura->>'concepto'), ''),
        nullif(btrim(p_factura->>'nota'), ''),
        v_actor,
        coalesce(nullif(p_factura->>'actor_name', ''), v_actor),
        coalesce(nullif(p_factura->>'empresa_id', ''), 'empresa-mits')
    )
    RETURNING * INTO v_doc;

    -- 2. Enlazar origen si aplica
    IF v_orden_id IS NOT NULL THEN
        INSERT INTO public.retencion_documento_origenes (documento_id, orden_id)
        VALUES (v_doc.id, v_orden_id);
    END IF;

    -- 3. Insertar cada línea de retención
    FOR v_linea IN SELECT value FROM jsonb_array_elements(coalesce(p_lineas, '[]'::jsonb)) LOOP
        v_tipo := upper(coalesce(nullif(v_linea->>'tipo', ''), 'ISLR'));
        v_base := coalesce(nullif(v_linea->>'base', '')::numeric, 0);
        v_monto := coalesce(nullif(v_linea->>'monto', '')::numeric, 0);

        IF v_moneda = 'USD' THEN
            v_base_bs := round(v_base * v_tasa, 2);
            v_monto_bs := round(v_monto * v_tasa, 2);
        ELSE
            v_base_bs := v_base;
            v_monto_bs := v_monto;
        END IF;

        -- Generar comprobante R14 de 14 dígitos (AAAAMMSSSSSSSS)
        SELECT coalesce(max(nullif(regexp_replace(substring(coalesce(comprobante_nro, numero_comprobante), 7, 8), '[^0-9]', '', 'g'), '')::bigint), 0) + 1
          INTO v_secuencia
          FROM public.retenciones
         WHERE coalesce(comprobante_periodo, periodo) = v_periodo;

        v_comp_nro := coalesce(nullif(btrim(v_linea->>'comprobante_nro'), ''), v_periodo || lpad(v_secuencia::text, 8, '0'));

        INSERT INTO public.retenciones (
            documento_id,
            tipo, tipo_impuesto,
            numero, numero_comprobante, comprobante_nro,
            periodo, comprobante_periodo,
            fecha_emision, fecha, fecha_entrega,
            rol, estado,
            proveedor_id, contraparte_nombre, proveedor_nombre, contraparte_rif, proveedor_rif,
            orden_id,
            factura_nro, factura_numero, factura_control, factura_fecha, factura_total, total_factura,
            base, base_imponible, base_bs,
            porcentaje, alicuota_pct, sustraendo,
            monto, monto_retenido, monto_bs, monto_retenido_bs,
            impuesto_causado, monto_sin_derecho_credito_iva,
            iva_alicuota, iva_monto,
            moneda, tasa,
            concepto_codigo, concepto_islr_codigo, concepto, concepto_islr_nombre,
            municipio, descripcion, observacion,
            quincena, empresa_id, actor, actor_name
        ) VALUES (
            v_doc.id,
            lower(v_tipo), v_tipo,
            nextval('public.retenciones_numero_seq'), v_comp_nro, v_comp_nro,
            v_periodo, v_periodo,
            v_fecha_emision, v_fecha_emision, nullif(v_linea->>'fecha_entrega', '')::date,
            'practicada', 'registrada',
            v_prov_id, v_prov_nombre, v_prov_nombre, v_prov_rif, v_prov_rif,
            v_orden_id,
            v_doc.factura_nro, v_doc.factura_nro, v_doc.factura_control, v_doc.factura_fecha, v_doc.factura_total, v_doc.factura_total,
            v_base, v_base, v_base_bs,
            coalesce(nullif(v_linea->>'porcentaje', '')::numeric, 0), coalesce(nullif(v_linea->>'porcentaje', '')::numeric, 0), nullif(v_linea->>'sustraendo', '')::numeric,
            v_monto, v_monto, v_monto_bs, v_monto_bs,
            coalesce(nullif(v_linea->>'impuesto_causado', '')::numeric, nullif(v_linea->>'iva_monto', '')::numeric, 0),
            coalesce(nullif(v_linea->>'monto_sin_derecho_credito_iva', '')::numeric, 0),
            nullif(v_linea->>'iva_alicuota', '')::numeric, nullif(v_linea->>'iva_monto', '')::numeric,
            v_moneda, v_tasa,
            nullif(v_linea->>'concepto_codigo', ''), nullif(v_linea->>'concepto_codigo', ''),
            nullif(btrim(v_linea->>'concepto'), ''), nullif(btrim(v_linea->>'concepto'), ''),
            nullif(btrim(v_linea->>'municipio'), ''), nullif(btrim(v_linea->>'descripcion'), ''), nullif(btrim(v_linea->>'descripcion'), ''),
            case when extract(day from v_fecha_factura) <= 15 then 1 else 2 end,
            'empresa-mits', v_actor, v_actor
        )
        RETURNING * INTO v_ret;

        v_salida_lineas := v_salida_lineas || jsonb_build_array(to_jsonb(v_ret));
    END LOOP;

    RETURN jsonb_build_object(
        'factura', to_jsonb(v_doc),
        'lineas', v_salida_lineas
    );
END;
$$;

-- ----------------------------------------------------------------------------
-- 10. RPC PARA RETENER DESPUÉS: public.retencion_lineas_registrar
-- ----------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.retencion_lineas_registrar(uuid, jsonb) CASCADE;
CREATE OR REPLACE FUNCTION public.retencion_lineas_registrar(p_documento_id uuid, p_lineas jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
    v_doc public.retencion_documentos;
    v_ret public.retenciones;
    v_linea jsonb;
    v_salida_lineas jsonb := '[]'::jsonb;
    v_periodo text;
    v_secuencia bigint;
    v_comp_nro text;
    v_tipo text;
    v_monto numeric;
    v_monto_bs numeric;
    v_base numeric;
    v_base_bs numeric;
    v_actor text;
BEGIN
    SELECT * INTO v_doc FROM public.retencion_documentos WHERE id = p_documento_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'RET_DOC_NO_EXISTE: el documento fiscal no existe.';
    END IF;

    v_periodo := to_char(v_doc.factura_fecha, 'YYYYMM');
    v_actor := coalesce(nullif(auth.jwt()->>'email', ''), current_user);

    FOR v_linea IN SELECT value FROM jsonb_array_elements(coalesce(p_lineas, '[]'::jsonb)) LOOP
        v_tipo := upper(coalesce(nullif(v_linea->>'tipo', ''), 'ISLR'));
        v_base := coalesce(nullif(v_linea->>'base', '')::numeric, 0);
        v_monto := coalesce(nullif(v_linea->>'monto', '')::numeric, 0);

        IF v_doc.moneda = 'USD' THEN
            v_base_bs := round(v_base * v_doc.tasa, 2);
            v_monto_bs := round(v_monto * v_doc.tasa, 2);
        ELSE
            v_base_bs := v_base;
            v_monto_bs := v_monto;
        END IF;

        SELECT coalesce(max(nullif(regexp_replace(substring(coalesce(comprobante_nro, numero_comprobante), 7, 8), '[^0-9]', '', 'g'), '')::bigint), 0) + 1
          INTO v_secuencia
          FROM public.retenciones
         WHERE coalesce(comprobante_periodo, periodo) = v_periodo;

        v_comp_nro := coalesce(nullif(btrim(v_linea->>'comprobante_nro'), ''), v_periodo || lpad(v_secuencia::text, 8, '0'));

        INSERT INTO public.retenciones (
            documento_id, tipo, tipo_impuesto,
            numero, numero_comprobante, comprobante_nro,
            periodo, comprobante_periodo,
            fecha_emision, fecha,
            rol, estado,
            proveedor_id, contraparte_nombre, proveedor_nombre, contraparte_rif, proveedor_rif,
            orden_id,
            factura_nro, factura_numero, factura_control, factura_fecha, factura_total, total_factura,
            base, base_imponible, base_bs,
            porcentaje, alicuota_pct, sustraendo,
            monto, monto_retenido, monto_bs, monto_retenido_bs,
            impuesto_causado, monto_sin_derecho_credito_iva,
            moneda, tasa,
            concepto_codigo, concepto_islr_codigo, concepto, concepto_islr_nombre,
            municipio, descripcion, observacion,
            quincena, empresa_id, actor, actor_name
        ) VALUES (
            v_doc.id, lower(v_tipo), v_tipo,
            nextval('public.retenciones_numero_seq'), v_comp_nro, v_comp_nro,
            v_periodo, v_periodo,
            current_date, current_date,
            'practicada', 'registrada',
            v_doc.proveedor_id, v_doc.razon_social, v_doc.razon_social, v_doc.rif, v_doc.rif,
            v_doc.orden_id,
            v_doc.factura_nro, v_doc.factura_nro, v_doc.factura_control, v_doc.factura_fecha, v_doc.factura_total, v_doc.factura_total,
            v_base, v_base, v_base_bs,
            coalesce(nullif(v_linea->>'porcentaje', '')::numeric, 0), coalesce(nullif(v_linea->>'porcentaje', '')::numeric, 0), nullif(v_linea->>'sustraendo', '')::numeric,
            v_monto, v_monto, v_monto_bs, v_monto_bs,
            coalesce(nullif(v_linea->>'impuesto_causado', '')::numeric, 0),
            coalesce(nullif(v_linea->>'monto_sin_derecho_credito_iva', '')::numeric, 0),
            v_doc.moneda, v_doc.tasa,
            nullif(v_linea->>'concepto_codigo', ''), nullif(v_linea->>'concepto_codigo', ''),
            nullif(btrim(v_linea->>'concepto'), ''), nullif(btrim(v_linea->>'concepto'), ''),
            nullif(btrim(v_linea->>'municipio'), ''), nullif(btrim(v_linea->>'descripcion'), ''), nullif(btrim(v_linea->>'descripcion'), ''),
            case when extract(day from v_doc.factura_fecha) <= 15 then 1 else 2 end,
            'empresa-mits', v_actor, v_actor
        )
        RETURNING * INTO v_ret;

        v_salida_lineas := v_salida_lineas || jsonb_build_array(to_jsonb(v_ret));
    END LOOP;

    RETURN jsonb_build_object(
        'factura', to_jsonb(v_doc),
        'lineas', v_salida_lineas
    );
END;
$$;

-- ----------------------------------------------------------------------------
-- 11. PERMISOS Y POLÍTICAS RLS (ACCESO POSTGREST COMPLETO)
-- ----------------------------------------------------------------------------
GRANT ALL ON public.config TO postgres, service_role, authenticated, anon;
GRANT ALL ON public.retencion_documentos TO postgres, service_role, authenticated, anon;
GRANT ALL ON public.retenciones TO postgres, service_role, authenticated, anon;
GRANT ALL ON public.retencion_documento_origenes TO postgres, service_role, authenticated, anon;
GRANT ALL ON public.retencion_decisiones TO postgres, service_role, authenticated, anon;
GRANT ALL ON public.retencion_empresas_receptoras TO postgres, service_role, authenticated, anon;
GRANT ALL ON public.retencion_impuestos TO postgres, service_role, authenticated, anon;
GRANT ALL ON SEQUENCE public.retenciones_numero_seq TO postgres, service_role, authenticated, anon;
GRANT SELECT ON public.retencion_facturas_resumen TO postgres, service_role, authenticated, anon;

GRANT EXECUTE ON FUNCTION public.retencion_factura_registrar(jsonb, jsonb) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.retencion_lineas_registrar(uuid, jsonb) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.retencion_empresa_practica(text, date) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.retencion_empresa_practica(text, text, date) TO anon, authenticated, service_role;

ALTER TABLE public.retencion_documentos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS retencion_documentos_all ON public.retencion_documentos;
CREATE POLICY retencion_documentos_all ON public.retencion_documentos FOR ALL TO authenticated, anon USING (true) WITH CHECK (true);

ALTER TABLE public.retenciones ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS retenciones_all ON public.retenciones;
CREATE POLICY retenciones_all ON public.retenciones FOR ALL TO authenticated, anon USING (true) WITH CHECK (true);

ALTER TABLE public.retencion_documento_origenes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS retencion_documento_origenes_all ON public.retencion_documento_origenes;
CREATE POLICY retencion_documento_origenes_all ON public.retencion_documento_origenes FOR ALL TO authenticated, anon USING (true) WITH CHECK (true);

ALTER TABLE public.retencion_decisiones ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS retencion_decisiones_all ON public.retencion_decisiones;
CREATE POLICY retencion_decisiones_all ON public.retencion_decisiones FOR ALL TO authenticated, anon USING (true) WITH CHECK (true);

ALTER TABLE public.retencion_empresas_receptoras ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS retencion_empresas_receptoras_all ON public.retencion_empresas_receptoras;
CREATE POLICY retencion_empresas_receptoras_all ON public.retencion_empresas_receptoras FOR ALL TO authenticated, anon USING (true) WITH CHECK (true);

ALTER TABLE public.retencion_impuestos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS retencion_impuestos_all ON public.retencion_impuestos;
CREATE POLICY retencion_impuestos_all ON public.retencion_impuestos FOR ALL TO authenticated, anon USING (true) WITH CHECK (true);

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'retenciones_conceptos') THEN
        ALTER TABLE public.retenciones_conceptos ENABLE ROW LEVEL SECURITY;
        DROP POLICY IF EXISTS retenciones_conceptos_all ON public.retenciones_conceptos;
        CREATE POLICY retenciones_conceptos_all ON public.retenciones_conceptos FOR ALL TO authenticated, anon USING (true) WITH CHECK (true);
    END IF;
    IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'retencion_numeros') THEN
        ALTER TABLE public.retencion_numeros ENABLE ROW LEVEL SECURITY;
        DROP POLICY IF EXISTS retencion_numeros_all ON public.retencion_numeros;
        CREATE POLICY retencion_numeros_all ON public.retencion_numeros FOR ALL TO authenticated, anon USING (true) WITH CHECK (true);
    END IF;
    IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'retencion_periodos') THEN
        ALTER TABLE public.retencion_periodos ENABLE ROW LEVEL SECURITY;
        DROP POLICY IF EXISTS retencion_periodos_all ON public.retencion_periodos;
        CREATE POLICY retencion_periodos_all ON public.retencion_periodos FOR ALL TO authenticated, anon USING (true) WITH CHECK (true);
    END IF;
END $$;

COMMIT;

-- ============================================================================
-- VERIFICACIÓN Y PRUEBA INMEDIATA: GENERAR LA PRIMERA RETENCIÓN OFICIAL EN LA CANTERA
-- ============================================================================
-- Ejecutar el siguiente bloque para probar que el motor funciona y genera comprobante:
/*
SELECT public.retencion_factura_registrar(
    jsonb_build_object(
        'rol', 'practicada',
        'tipo_documento', 'factura',
        'factura_nro', 'TEST-MITS-001',
        'factura_control', '00-0001',
        'factura_fecha', current_date,
        'factura_total', 1000.00,
        'moneda', 'USD',
        'tasa', 50.00,
        'razon_social', 'PROVEEDOR PILOTO LA CANTERA, C.A.',
        'rif', 'J-12345678-9',
        'sujeto', 'pj_domiciliada'
    ),
    jsonb_build_array(
        jsonb_build_object(
            'tipo', 'ISLR',
            'base', 1000.00,
            'porcentaje', 2.00,
            'monto', 20.00,
            'concepto_codigo', '004',
            'concepto', 'Ejecución de obras y servicios en general'
        )
    )
);

-- Verificar que se guardó con su comprobante de 14 dígitos (ej: 20261100000001):
SELECT comprobante_nro, factura_nro, contraparte_nombre, monto, moneda, estado
FROM public.retenciones
WHERE factura_nro = 'TEST-MITS-001';
*/
