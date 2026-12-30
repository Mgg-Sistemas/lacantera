alter table public.retencion_reintegros add column if not exists aviso_compras jsonb;

create or replace function private.reintegro_vinculado_a_compras(p_doc public.retencion_documentos)
returns boolean language sql stable set search_path = '' as $$
  select coalesce(p_doc.nota, '') !~* 'procedente de buz[oó]n m[oó]vil'
    and (p_doc.orden_id is not null or p_doc.compra_directa_id is not null or p_doc.servicio_directo_id is not null
      or exists (select 1 from public.retencion_documento_origenes o where o.documento_id=p_doc.id
        and (o.orden_id is not null or o.compra_directa_id is not null or o.servicio_directo_id is not null)));
$$;
revoke all on function private.reintegro_vinculado_a_compras(public.retencion_documentos) from public, anon, authenticated;

create or replace function private.puede_seguimiento_reintegro(p_id text, p_escritura boolean)
returns boolean language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and exists (
    select 1 from public.retencion_reintegros r
    join public.retencion_documentos d on d.id=r.documento_id
    where r.id::text=p_id and r.cancelado_en is null
      and (not p_escritura or (r.fecha_reintegro is null and r.movimiento_id is null))
      and (
        private.tiene_permiso('RETENCIONES', case when p_escritura then 'ESCRITURA' else 'LECTURA' end)
        or (private.tiene_permiso('COMPRAS', case when p_escritura then 'ESCRITURA' else 'LECTURA' end)
          and private.reintegro_vinculado_a_compras(d))
      )
  );
$$;
revoke all on function private.puede_seguimiento_reintegro(text, boolean) from public, anon;
grant execute on function private.puede_seguimiento_reintegro(text, boolean) to authenticated;

create or replace function public.listar_seguimiento_reintegros(p_desde_compras boolean)
returns table (id uuid, registrado_en timestamptz, registro jsonb)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.exigir_usuario_activo();
  if not coalesce(private.tiene_permiso(case when p_desde_compras then 'COMPRAS' else 'RETENCIONES' end, 'LECTURA'), false) then
    raise exception 'Sin permiso para consultar reintegros' using errcode='42501';
  end if;
  return query
    select r.id, r.registrado_en, jsonb_build_object(
      'id',r.id,'monto_bs',r.monto_bs,'fecha_reintegro',r.fecha_reintegro,
      'aviso_compras',r.aviso_compras - 'registradoPor',
      'datos',jsonb_build_object(
        'empresaId',d.empresa_id,'proveedor',d.razon_social,'proveedorRif',d.rif,
        'facturas',case when nullif(d.factura_nro,'') is null then '[]'::jsonb else jsonb_build_array(d.factura_nro) end,
        'fechaEmision',coalesce(r.datos->>'fechaEmision',d.factura_fecha::text),
        'moneda',r.datos->>'moneda','montoUsd',r.datos->'montoUsd',
        'tipoRetencion',r.datos->>'tipoRetencion','numeroComprobante',r.datos->>'numeroComprobante',
        'ordenId',o.id::text,
        'codigoOc',coalesce(nullif(o.oc_codigo,''),nullif(r.datos->>'codigoOc',''))
      ))
    from public.retencion_reintegros r join public.retencion_documentos d on d.id=r.documento_id
    left join lateral (
      select case when count(distinct x.id) = 1 then min(x.id) end as id
      from (
        select coalesce(d.orden_id,d.compra_directa_id,d.servicio_directo_id) as id
        union all
        select coalesce(f.orden_id,f.compra_directa_id,f.servicio_directo_id)
        from public.retencion_documento_origenes f where f.documento_id=d.id
      ) x
    ) enlace on true
    left join public.compras_ordenes o on o.id=enlace.id
    where r.cancelado_en is null and r.monto_bs>0
      and (not p_desde_compras or private.reintegro_vinculado_a_compras(d));
end;
$$;
revoke all on function public.listar_seguimiento_reintegros(boolean) from public, anon;
grant execute on function public.listar_seguimiento_reintegros(boolean) to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('avisos-reintegro-proveedor','avisos-reintegro-proveedor',false,10485760,
  array['application/pdf','image/png','image/jpeg','image/webp','image/gif'])
on conflict (id) do nothing;

create policy avisos_reintegro_leer on storage.objects for select to authenticated
using (bucket_id='avisos-reintegro-proveedor' and private.puede_seguimiento_reintegro(split_part(name,'/',1),false));
create policy avisos_reintegro_cargar on storage.objects for insert to authenticated
with check (bucket_id='avisos-reintegro-proveedor' and private.puede_seguimiento_reintegro(split_part(name,'/',1),true));
create policy avisos_reintegro_retirar_carga on storage.objects for delete to authenticated
using (bucket_id='avisos-reintegro-proveedor' and owner_id=auth.uid()::text
  and private.puede_seguimiento_reintegro(split_part(name,'/',1),true));

create or replace function public.registrar_seguimiento_reintegro_proveedor(p_id uuid,p_recibido boolean,p_fecha date,p_soportes jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  aviso jsonb;
begin
  perform private.exigir_usuario_activo();
  if not private.puede_seguimiento_reintegro(p_id::text,true) then
    raise exception 'El reintegro no está disponible para registrar recepción' using errcode='42501';
  end if;
  if p_recibido is null or jsonb_typeof(p_soportes) is distinct from 'array'
    or (p_recibido and (p_fecha is null or p_fecha>(now() at time zone 'America/Caracas')::date))
    or (not p_recibido and (p_fecha is not null or p_soportes is distinct from '[]'::jsonb)) then
    raise exception 'Revisa el estado y la fecha de recepción' using errcode='22023';
  end if;
  if jsonb_array_length(p_soportes)>7
    or (select count(*) from jsonb_array_elements(p_soportes) a where a->>'tipo'='application/pdf')>1
    or (select count(*) from jsonb_array_elements(p_soportes) a where a->>'tipo' like 'image/%')>6
    or exists (select 1 from jsonb_array_elements(p_soportes) a where (
      length(a->>'nombre') between 1 and 240
      and a->>'tipo' in ('application/pdf','image/png','image/jpeg','image/webp','image/gif')
      and split_part(a->>'path','/',1)=p_id::text
      and exists (select 1 from storage.objects o where o.bucket_id='avisos-reintegro-proveedor'
        and o.name=a->>'path' and o.owner_id=auth.uid()::text and o.metadata->>'mimetype'=a->>'tipo')
    ) is not true) then
    raise exception 'Revisa los soportes adjuntos' using errcode='22023';
  end if;
  update public.retencion_reintegros r
  set fecha_reintegro=p_fecha,
    aviso_compras=jsonb_build_object('fecha',p_fecha,'recibido',p_recibido,'referencia','',
      'soportes',p_soportes,'registradoEn',now(),'registradoPor',auth.uid())
  where r.id=p_id and r.fecha_reintegro is null and r.movimiento_id is null and r.cancelado_en is null
  returning r.aviso_compras into aviso;
  if not found then raise exception 'El reintegro cambió. Actualiza la lista.' using errcode='40001'; end if;
  return aviso - 'registradoPor';
end;
$$;
revoke all on function public.registrar_seguimiento_reintegro_proveedor(uuid,boolean,date,jsonb) from public, anon;
grant execute on function public.registrar_seguimiento_reintegro_proveedor(uuid,boolean,date,jsonb) to authenticated;

create table public.compras_faltantes_descartados (
  orden_id bigint primary key references public.compras_ordenes(id) on delete cascade,
  motivo text not null check (length(btrim(motivo)) between 1 and 500),
  descartado_en timestamptz not null default now(),
  descartado_por uuid not null
);
alter table public.compras_faltantes_descartados enable row level security;
revoke all on public.compras_faltantes_descartados from public, anon, authenticated;
grant select on public.compras_faltantes_descartados to authenticated;
create policy faltantes_descartados_lectura on public.compras_faltantes_descartados for select to authenticated
using ((select private.tiene_permiso('COMPRAS','LECTURA')));

create or replace function public.compras_descartar_faltante(p_orden_id bigint,p_motivo text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  descarte public.compras_faltantes_descartados%rowtype;
begin
  perform private.exigir_usuario_activo();
  if not coalesce(private.tiene_permiso('COMPRAS','ESCRITURA'),false) then
    raise exception 'Sin permiso de Compras' using errcode='42501';
  end if;
  if coalesce(length(btrim(p_motivo)),0) not between 1 and 500 then
    raise exception 'Indica el motivo del descarte' using errcode='22023';
  end if;
  perform 1 from public.compras_ordenes o where id=p_orden_id and o.recibida_en is not null
    and o.clase='producto' and o.anulada_en is null
    and exists (select 1 from jsonb_array_elements(o.items) i
      where case when (i->>'cantidad_recibida') ~ '^[0-9]+([.][0-9]+)?$' and (i->>'cantidad') ~ '^[0-9]+([.][0-9]+)?$'
        then (i->>'cantidad_recibida')::numeric<(i->>'cantidad')::numeric else false end)
  for update;
  if not found then raise exception 'La orden no tiene faltantes de recepción' using errcode='22023'; end if;
  insert into public.compras_faltantes_descartados(orden_id,motivo,descartado_por)
    values (p_orden_id,btrim(p_motivo),auth.uid()) on conflict(orden_id) do nothing returning * into descarte;
  if not found then select * into strict descarte from public.compras_faltantes_descartados where orden_id=p_orden_id; end if;
  return to_jsonb(descarte)-'descartado_por';
end;
$$;
revoke all on function public.compras_descartar_faltante(bigint,text) from public, anon;
grant execute on function public.compras_descartar_faltante(bigint,text) to authenticated;
create or replace function public.retencion_reintegro_pendiente(p_documento uuid,p_datos jsonb)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_d public.retencion_documentos;
  v_id uuid;
  v_monto numeric;
begin
  perform private.exigir_usuario_activo();
  if not private.tiene_permiso('RETENCIONES','ESCRITURA') then
    raise exception 'Se requiere permiso de Retenciones.' using errcode='42501';
  end if;
  select * into v_d from public.retencion_documentos where id=p_documento for update;
  if v_d.id is null or v_d.rol <> 'practicada' then
    raise exception 'Se requiere un documento con retenciones practicadas.' using errcode='22023';
  end if;
  select round(sum(case when r.moneda='USD' then coalesce(r.monto_bs,r.monto*r.tasa) else r.monto end),2)
    into v_monto from public.retenciones r where r.documento_id=p_documento and r.estado<>'anulada';
  if coalesce(v_monto,0)<=0 then
    raise exception 'La factura no tiene montos retenidos.' using errcode='22023';
  end if;
  insert into public.retencion_reintegros(documento_id,datos,monto_bs)
    values (p_documento,p_datos || jsonb_build_object('proveedor',v_d.razon_social,'proveedorRif',v_d.rif,
      'empresaId',v_d.empresa_id,'facturas',jsonb_build_array(v_d.factura_nro)),v_monto)
      on conflict(documento_id) do update set monto_bs=excluded.monto_bs, datos=excluded.datos
        where retencion_reintegros.movimiento_id is null and retencion_reintegros.fecha_reintegro is null
    returning id into v_id;
  if v_id is null then
    raise exception 'El reintegro de la factura ya fue cobrado.' using errcode='22023';
  end if;
  return v_id;
end;
$$;

notify pgrst,'reload schema';
