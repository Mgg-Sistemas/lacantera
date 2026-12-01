create or replace function public.compras_aprobar_orden(p_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_o public.compras_ordenes;
begin
  perform private.exigir_usuario_activo();

  if not private.puede_accion('COMPRAS.APROBAR_COMPRA') then
    raise exception 'Se requiere el permiso Aprobar la compra para aprobar una solicitud.'
      using errcode = '42501';
  end if;

  select o.* into v_o from public.compras_ordenes o where o.id = p_id for update;
  if v_o.id is null then
    raise exception 'Esa solicitud no existe o fue eliminada.' using errcode = 'P0002';
  end if;

  if v_o.estado <> 'pendiente' then
    raise exception 'La solicitud % está en «%»: solo se aprueba una solicitud pendiente.', v_o.codigo, v_o.estado
      using errcode = '55000';
  end if;

  update public.compras_ordenes
     set estado = 'aprobada',
         aprobada_por = (select auth.uid()),
         aprobada_por_nombre = private.compras_mi_nombre(),
         aprobada_en = now(),
         historial = historial || private.compras_evento('aprobada')
   where id = p_id
  returning * into v_o;

  perform private.compras_avisar(v_o, 'PEDIDO_APROBADO', format('Solicitud aprobada: %s', v_o.codigo), array['COMPRAS']);
end;
$$;
