alter table public.retencion_facturas_externas
  add column archivada_en timestamptz,
  add column archivada_por uuid;

-- Las cuentas de la aplicación pueden cambiar el estado operativo, pero el
-- archivo y la recuperación deben pasar por la RPC.
revoke delete, update on public.retencion_facturas_externas from public, anon, authenticated;
grant update (estatus) on public.retencion_facturas_externas to authenticated;

create policy retencion_buzon_insertar_activa on public.retencion_facturas_externas
as restrictive for insert to authenticated
with check (archivada_en is null and archivada_por is null);

create policy retencion_buzon_editar_activa on public.retencion_facturas_externas
as restrictive for update to authenticated
using (archivada_en is null) with check (archivada_en is null);

create function public.retencion_buzon_archivar(p_id text, p_archivar boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_f public.retencion_facturas_externas;
begin
  perform private.exigir_usuario_activo();
  if not private.tiene_permiso('RETENCIONES', 'ESCRITURA') then
    raise exception 'Se requiere escritura en Retenciones para archivar o recuperar una factura.' using errcode = '42501';
  end if;

  if p_archivar is null then
    raise exception 'Indica si se va a archivar o recuperar.' using errcode = '22023';
  end if;

  select * into v_f from public.retencion_facturas_externas where id::text = p_id for update;
  if not found then
    raise exception 'La factura del buzón ya no existe.' using errcode = 'P0002';
  end if;
  if p_archivar and v_f.estatus = 'retenida' then
    raise exception 'Una factura retenida se gestiona desde el Libro Fiscal.' using errcode = '55000';
  end if;

  update public.retencion_facturas_externas
     set archivada_en = case when p_archivar then coalesce(v_f.archivada_en, now()) end,
         archivada_por = case when p_archivar then coalesce(v_f.archivada_por, auth.uid()) end
   where id = v_f.id and (archivada_en is not null) is distinct from p_archivar;
end;
$$;

revoke all on function public.retencion_buzon_archivar(text,boolean) from public, anon;
grant execute on function public.retencion_buzon_archivar(text,boolean) to authenticated;

-- El cliente puede limpiar soportes de un envío fallido. Los adjuntos de un
-- registro guardado, incluido uno archivado, conservan su vínculo.
create function private.retencion_soporte_buzon_referenciado(p_ruta text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.retencion_facturas_externas f
     where f.adjuntos @> jsonb_build_array(jsonb_build_object('path',p_ruta))
  );
$$;

create function private.compras_soporte_recepcion_referenciado(p_ruta text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.compras_recepciones r
     where r.documento_path = p_ruta or r.fotos @> jsonb_build_array(jsonb_build_object('path',p_ruta))
  ) or exists (
    select 1 from public.compras_ordenes o
     where o.factura_path = p_ruta
  );
$$;

revoke all on function private.retencion_soporte_buzon_referenciado(text), private.compras_soporte_recepcion_referenciado(text) from public, anon;
grant execute on function private.retencion_soporte_buzon_referenciado(text), private.compras_soporte_recepcion_referenciado(text) to authenticated;

drop policy "retenciones-facturas-externas insert" on storage.objects;
create policy "retenciones-facturas-externas insert" on storage.objects for insert to authenticated
with check (
  bucket_id = 'retenciones-facturas-externas'
  and (select private.tiene_permiso('RETENCIONES','ESCRITURA'))
  and name ~ '^[a-z0-9][a-z0-9-]{2,63}/[^/]{1,200}$'
  and position('..' in name) = 0
);

drop policy "retenciones-facturas-externas read" on storage.objects;
create policy "retenciones-facturas-externas read" on storage.objects for select to authenticated
using (bucket_id = 'retenciones-facturas-externas' and (select private.tiene_permiso('RETENCIONES','LECTURA')));

drop policy "retenciones-facturas-externas update" on storage.objects;

drop policy "retenciones-facturas-externas delete" on storage.objects;
create policy "retenciones-facturas-externas delete" on storage.objects for delete to authenticated
using (
  bucket_id = 'retenciones-facturas-externas'
  and (select private.tiene_permiso('RETENCIONES','ESCRITURA'))
  and not private.retencion_soporte_buzon_referenciado(name)
);

create policy compras_recepciones_proteger_soportes on storage.objects as restrictive for delete to authenticated
using (bucket_id <> 'compras-recepciones' or not private.compras_soporte_recepcion_referenciado(name));

notify pgrst, 'reload schema';
