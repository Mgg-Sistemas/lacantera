begin;

alter table public.empleado_familiares
  add column genero text check (genero in ('MASCULINO', 'FEMENINO')),
  add column estudia boolean not null default false,
  add column discapacidad boolean not null default false;

create function public.guardar_familiar_de_empleado_completo(
  p_empleado_id bigint, p_nombres text, p_apellidos text, p_parentesco text,
  p_id bigint, p_fecha_nacimiento date, p_cedula text, p_depende boolean, p_nota text,
  p_genero text, p_estudia boolean, p_discapacidad boolean
) returns bigint
language plpgsql security definer set search_path = ''
as $$
declare v_id bigint;
begin
  perform private.exigir_rol('RRHH');
  v_id := public.guardar_familiar_de_empleado(
    p_empleado_id, p_nombres, p_apellidos, p_parentesco, p_id,
    p_fecha_nacimiento, p_cedula, p_depende, p_nota
  );
  update public.empleado_familiares
     set genero = p_genero, estudia = coalesce(p_estudia, false),
         discapacidad = coalesce(p_discapacidad, false)
   where id = v_id and empleado_id = p_empleado_id;
  return v_id;
end;
$$;

revoke all on function public.guardar_familiar_de_empleado_completo(bigint,text,text,text,bigint,date,text,boolean,text,text,boolean,boolean) from public, anon;
grant execute on function public.guardar_familiar_de_empleado_completo(bigint,text,text,text,bigint,date,text,boolean,text,text,boolean,boolean) to authenticated;

commit;
