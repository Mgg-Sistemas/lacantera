-- Conservar el soporte usado para registrar la factura fiscal en la misma transacción.
do $migracion$
declare
  ddl text := replace(pg_get_functiondef('public.retencion_factura_registrar(jsonb,jsonb)'::regprocedure), chr(13), '');
  punto constant text := '    FOR v_linea IN SELECT value FROM jsonb_array_elements';
begin
  if strpos(ddl, punto) = 0 then
    raise exception 'Revisar la versión instalada de retencion_factura_registrar antes de aplicar el enlace.';
  end if;

  ddl := replace(ddl, punto, $cambio$    IF nullif(p_factura->>'adjunto_id', '') IS NOT NULL THEN
        PERFORM 1
          FROM public.adjuntos_directos a
         WHERE a.id = (p_factura->>'adjunto_id')::uuid
           AND a.ref_id = v_did::text
           AND a.modulo = CASE v_dk WHEN 'oc' THEN 'orden_factura' WHEN 'compra_directa' THEN 'compra' WHEN 'servicio_directo' THEN 'servicio' END
           AND (a.es_factura IS TRUE OR (a.es_factura IS NULL AND a.modulo IN ('compra', 'servicio')))
         FOR UPDATE;
        IF NOT FOUND THEN
            RAISE EXCEPTION 'El soporte no corresponde a la factura del origen seleccionado.' USING errcode = '22023';
        END IF;
        IF EXISTS (SELECT 1 FROM public.retencion_documento_origenes WHERE adjunto_id = (p_factura->>'adjunto_id')::uuid) THEN
            RAISE EXCEPTION 'El soporte ya está asociado a una factura registrada.' USING errcode = '23505';
        END IF;

        UPDATE public.retencion_documento_origenes p
           SET adjunto_id = (p_factura->>'adjunto_id')::uuid
         WHERE p.documento_id = v_doc.id
           AND (p.orden_id = v_orden_id OR p.compra_directa_id = v_compra_id OR p.servicio_directo_id = v_servicio_id);
        IF NOT FOUND THEN
            RAISE EXCEPTION 'No se encontró el vínculo entre la factura y su origen.' USING errcode = '22023';
        END IF;
    END IF;

    FOR v_linea IN SELECT value FROM jsonb_array_elements$cambio$);

  execute ddl;
end;
$migracion$;

-- La Cantera carga sus facturas de OC en compras-recepciones.
alter table public.adjuntos_directos add column bucket text;

alter table public.adjuntos_directos drop constraint adjuntos_directos_es_factura;
alter table public.adjuntos_directos add constraint adjuntos_directos_es_factura check (
  (modulo <> 'orden' or es_factura is not true)
  and (modulo <> 'orden_factura' or (
    es_factura is true and (
      (bucket is null and path like '%/facturas/%')
      or (bucket is not distinct from 'compras-recepciones' and split_part(path, '/', 1) = ref_id
          and split_part(path, '/', 2) ~ '^(factura|documento)-[^/]+$' and split_part(path, '/', 3) = '')
    )
  ))
);

do $vista$
declare
  definicion text := pg_get_viewdef('public.origen_facturas_adjuntos_estado'::regclass);
begin
  if strpos(definicion, '''compras-oc''::text') = 0 then
    raise exception 'Revisar la vista de adjuntos antes de actualizar el bucket.';
  end if;
  execute 'create or replace view public.origen_facturas_adjuntos_estado as '
       || rtrim(replace(definicion, '''compras-oc''::text', 'coalesce(a.bucket, ''compras-oc'')'), ';')
       || $filtro$ and (a.bucket is distinct from 'compras-recepciones'
           or exists (select 1 from public.retencion_documento_origenes p where p.adjunto_id = a.id)
           or exists (select 1 from public.compras_ordenes o
                      where o.id::text = a.ref_id and o.factura_path = a.path
                        and coalesce(o.factura_tipo, o.comprobante_tipo) = 'factura'))$filtro$;
end;
$vista$;

create function private.compras_publicar_factura_en_retenciones()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.oc_codigo is not null and new.factura_path is not null
     and coalesce(new.factura_tipo, new.comprobante_tipo) = 'factura'
     and exists (select 1 from storage.objects s where s.bucket_id = 'compras-recepciones' and s.name = new.factura_path) then
    insert into public.adjuntos_directos(id, modulo, ref_id, path, nombre, es_factura, bucket)
    values (md5('compras-recepciones:' || new.id::text || ':' || new.factura_path)::uuid,
            'orden_factura', new.id::text, new.factura_path, coalesce(new.factura_nombre, 'Factura'),
            true, 'compras-recepciones')
    on conflict (id) do nothing;
  end if;
  return new;
end;
$$;

revoke all on function private.compras_publicar_factura_en_retenciones() from public, anon, authenticated;

create trigger trg_compras_publicar_factura_en_retenciones
after insert or update of oc_codigo, factura_path, factura_tipo, comprobante_tipo on public.compras_ordenes
for each row execute function private.compras_publicar_factura_en_retenciones();

insert into public.adjuntos_directos(id, modulo, ref_id, path, nombre, es_factura, bucket)
select md5('compras-recepciones:' || o.id::text || ':' || o.factura_path)::uuid,
       'orden_factura', o.id::text, o.factura_path, coalesce(o.factura_nombre, 'Factura'), true, 'compras-recepciones'
  from public.compras_ordenes o
  join storage.objects s on s.bucket_id = 'compras-recepciones' and s.name = o.factura_path
 where o.oc_codigo is not null and coalesce(o.factura_tipo, o.comprobante_tipo) = 'factura'
on conflict (id) do nothing;

notify pgrst, 'reload schema';
create function private.retencion_factura_recepcion_vinculada(p_ruta text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.adjuntos_directos a
    join public.retencion_documento_origenes r on r.adjunto_id = a.id
    where a.bucket = 'compras-recepciones' and a.path = p_ruta
  );
$$;

revoke all on function private.retencion_factura_recepcion_vinculada(text) from public, anon;
grant execute on function private.retencion_factura_recepcion_vinculada(text) to authenticated;

create policy retenciones_recepcion_leer_factura_vinculada on storage.objects
for select to authenticated using (
  bucket_id = 'compras-recepciones'
  and (select private.tiene_permiso('RETENCIONES', 'LECTURA'))
  and private.retencion_factura_recepcion_vinculada(name)
);

create policy retenciones_recepcion_proteger_factura_vinculada on storage.objects
as restrictive for delete to authenticated using (
  bucket_id <> 'compras-recepciones' or not private.retencion_factura_recepcion_vinculada(name)
);

-- El catálogo heredado guarda ref_id como texto. Las órdenes de La Cantera usan bigint.
create or replace function public.retencion_documento_origenes_guarda()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare a public.adjuntos_directos;
begin
  if num_nonnulls(new.orden_id, new.compra_directa_id, new.servicio_directo_id) <> 1 then
    raise exception 'RET_ORIGEN_UNO: cada enlace va a una orden, compra directa o servicio directo.' using errcode = 'P0001';
  end if;
  if new.adjunto_id is not null then
    select * into a from public.adjuntos_directos where id = new.adjunto_id;
    if not found or not (a.es_factura is true or (a.es_factura is null and a.modulo in ('compra', 'servicio'))) then
      raise exception 'RET_ADJUNTO_NO_FACTURA: ese archivo no está marcado como factura.' using errcode = 'P0001';
    end if;
    if ((a.modulo = 'orden_factura' and a.ref_id = new.orden_id::text)
     or (a.modulo = 'compra' and a.ref_id = new.compra_directa_id::text)
     or (a.modulo = 'servicio' and a.ref_id = new.servicio_directo_id::text)) is not true then
      raise exception 'RET_ADJUNTO_ORIGEN: ese archivo de factura es de otro documento de origen.' using errcode = 'P0001';
    end if;
  end if;
  if tg_op = 'INSERT' then
    new.creado_por := coalesce(auth.jwt() ->> 'email', current_user);
    new.created_at := now();
  end if;
  return new;
end;
$$;
