begin;

alter table public.empleados add column tiene_alergias boolean,
  add column alergias_detalle text,
  add constraint empleado_alergias_detalle_check
    check (alergias_detalle is null or tiene_alergias is true);

create function public.guardar_declaracion_alergias(p_id bigint, p_tiene boolean, p_detalle text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform private.exigir_rol('RRHH');
  update public.empleados set tiene_alergias = p_tiene,
    alergias_detalle = case when p_tiene then nullif(btrim(left(p_detalle, 1000)), '') end
    where id = p_id;
  if not found then raise exception 'Ese trabajador no existe.' using errcode = 'P0002'; end if;
end;
$$;
revoke all on function public.guardar_declaracion_alergias(bigint,boolean,text) from public, anon;
grant execute on function public.guardar_declaracion_alergias(bigint,boolean,text) to authenticated;

commit;
