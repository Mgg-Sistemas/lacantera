create table private.compras_recepcion_intentos (
  orden_id bigint not null references public.compras_ordenes(id) on delete cascade,
  solicitud_id uuid not null,
  actor_id uuid not null,
  datos jsonb not null,
  resultado jsonb not null,
  primary key (orden_id, solicitud_id)
);

revoke all on table private.compras_recepcion_intentos from public, anon, authenticated, service_role;

alter function public.compras_recibir_orden(bigint,jsonb) set schema private;
revoke all on function private.compras_recibir_orden(bigint,jsonb) from public, anon, authenticated, service_role;

create function public.compras_recibir_orden(p_id bigint,p_datos jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_solicitud uuid;
  v_actor uuid := auth.uid();
  v_intento private.compras_recepcion_intentos;
  v_resultado jsonb;
  v_recepcion jsonb;
begin
  perform private.exigir_usuario_activo();
  if not private.compras_recibe_almacen() then
    raise exception 'Se requiere permiso de recepción del Almacén General.' using errcode = '42501';
  end if;

  v_solicitud := nullif(p_datos ->> 'solicitud_id', '')::uuid;
  if v_solicitud is not null then
    perform 1 from public.compras_ordenes where id = p_id for update;
    select * into v_intento from private.compras_recepcion_intentos
     where orden_id = p_id and solicitud_id = v_solicitud;
    if found then
      if v_intento.actor_id <> v_actor or v_intento.datos <> p_datos then
        raise exception 'Este intento de recepción ya se registró con otros datos.' using errcode = '22023';
      end if;
      return v_intento.resultado;
    end if;
  end if;

  v_resultado := private.compras_recibir_orden(p_id, p_datos - 'solicitud_id');
  select to_jsonb(r) into strict v_recepcion
    from public.compras_recepciones r where r.id = (v_resultado ->> 'recepcion_id')::bigint;
  v_resultado := v_resultado || jsonb_build_object('recepcion', v_recepcion);

  if v_solicitud is not null then
    insert into private.compras_recepcion_intentos(orden_id, solicitud_id, actor_id, datos, resultado)
    values (p_id, v_solicitud, v_actor, p_datos, v_resultado);
  end if;
  return v_resultado;
end;
$$;

revoke all on function public.compras_recibir_orden(bigint,jsonb) from public, anon;
grant execute on function public.compras_recibir_orden(bigint,jsonb) to authenticated, service_role;
notify pgrst, 'reload schema';
