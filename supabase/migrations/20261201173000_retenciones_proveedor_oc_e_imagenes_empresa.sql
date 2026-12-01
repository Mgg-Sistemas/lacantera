-- Las imágenes históricas sin empresa pertenecen al agente principal.
alter table public.retencion_agente_imagenes
  add column empresa_id text references public.retencion_empresas_receptoras(id);

alter table public.retencion_agente_imagenes
  drop constraint retencion_agente_imagenes_clase_desde_key;

create unique index retencion_imagen_principal_clase_desde
  on public.retencion_agente_imagenes (clase, desde) where empresa_id is null;
create unique index retencion_imagen_empresa_clase_desde
  on public.retencion_agente_imagenes (empresa_id, clase, desde) where empresa_id is not null;

create or replace function public.retencion_agente_imagen_vigente(p_clase text, p_fecha date)
returns text language sql stable set search_path = ''
as $$
  select i.ruta from public.retencion_agente_imagenes i
   where i.empresa_id is null and i.clase = p_clase and i.activo
     and i.desde <= coalesce(p_fecha, current_date)
   order by i.desde desc limit 1;
$$;

create or replace function private.retencion_proveedor_de_oc()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id bigint;
  v_rif text;
  v_nombre text;
begin
  if new.rol <> 'practicada' or new.orden_id is null then
    return new;
  end if;

  select o.proveedor_id, p.rif, p.nombre into v_id, v_rif, v_nombre
    from public.compras_ordenes o left join public.proveedores p on p.id = o.proveedor_id
   where o.id = new.orden_id
   for share of o;
  if v_id is null then
    return new;
  end if;

  if new.proveedor_id is not null and new.proveedor_id <> v_id then
    raise exception 'El proveedor debe coincidir con el de la Orden de Compra.' using errcode = '23514';
  end if;

  new.proveedor_id := v_id;
  if tg_op = 'INSERT' then
    new.rif := v_rif;
    new.razon_social := v_nombre;
  end if;
  return new;
end;
$$;

revoke all on function private.retencion_proveedor_de_oc() from public, anon, authenticated;

create trigger trg_retencion_documento_proveedor_oc
before insert or update of proveedor_id, orden_id on public.retencion_documentos
for each row execute function private.retencion_proveedor_de_oc();

create trigger trg_retencion_linea_proveedor_oc
before insert or update of proveedor_id, orden_id on public.retenciones
for each row execute function private.retencion_proveedor_de_oc();
-- La versión instalada registra el documento y sus líneas en una transacción.
-- Mantener su contrato, exigir escritura fiscal y serializar la asignación del número.
do $migracion$
declare
  ddl text := replace(pg_get_functiondef('public.retencion_factura_registrar(jsonb,jsonb)'::regprocedure), chr(13), '');
  inicio constant text := E'BEGIN\n    IF jsonb_typeof(p_lineas)';
  cabecera constant text := 'RETURNING * INTO v_doc;';
  numeracion constant text := 'SELECT coalesce(max(';
begin
  if strpos(ddl, inicio) = 0 or strpos(ddl, cabecera) = 0 or strpos(ddl, numeracion) = 0 then
    raise exception 'Revisar la versión instalada de retencion_factura_registrar antes de aplicar el cambio.';
  end if;

  ddl := replace(ddl, inicio, $inicio$BEGIN
    IF auth.role() IS DISTINCT FROM 'service_role' THEN
        PERFORM private.exigir_usuario_activo();
        IF NOT private.tiene_permiso('RETENCIONES', 'ESCRITURA') THEN
            RAISE EXCEPTION 'Se requiere permiso de escritura en Retenciones.' USING errcode = '42501';
        END IF;
    END IF;
    PERFORM pg_advisory_xact_lock(hashtextextended('retencion_factura_registrar', 0));

    IF jsonb_typeof(p_lineas)$inicio$);
  ddl := replace(ddl, cabecera, $cabecera$RETURNING * INTO v_doc;
    v_prov_id := v_doc.proveedor_id;
    v_prov_nombre := v_doc.razon_social;
    v_prov_rif := v_doc.rif;$cabecera$);
  execute ddl;
end;
$migracion$;
