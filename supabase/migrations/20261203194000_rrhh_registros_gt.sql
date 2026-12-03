begin;
create table public.rrhh_registros (
 id bigint generated always as identity primary key,
 seccion text not null check (seccion in ('descansos','administrativo','minutas')),
 empleado_id bigint references public.empleados(id),
 tipo text not null,
 desde date not null,
 hasta date,
 titulo text not null check (length(btrim(titulo)) between 1 and 240),
 detalle text not null default '' check (length(detalle) <= 10000),
 datos jsonb not null default '{}' check (jsonb_typeof(datos) = 'object' and (not datos ? 'acuerdos' or jsonb_typeof(datos->'acuerdos') = 'array')),
 monto numeric(14,2) check (monto >= 0),
 creado_en timestamptz not null default now(),
 creado_por uuid default auth.uid(),
 check (hasta is null or hasta >= desde),
 check (
   (seccion = 'descansos' and empleado_id is not null and tipo = 'descanso' and hasta is not null and monto is null)
   or (seccion = 'administrativo' and empleado_id is not null and tipo in ('vacacion','permiso','utilidad','nota')
     and (tipo <> 'utilidad' or monto > 0 and monto is not null)
     and (tipo not in ('vacacion','permiso') or hasta is not null))
   or (seccion = 'minutas' and empleado_id is null and tipo in ('borrador','cerrada') and hasta is null and monto is null)
 )
);
create index rrhh_registros_busqueda on public.rrhh_registros(seccion, desde desc, id desc);
alter table public.rrhh_registros enable row level security;
revoke all on public.rrhh_registros from anon, public, authenticated;
grant select on public.rrhh_registros to authenticated;
create policy rrhh_registros_lectura on public.rrhh_registros
 for select to authenticated using ((select private.tiene_permiso('NOMINA','LECTURA')));

create function public.rrhh_guardar_registro(p_id bigint, p_fila jsonb)
returns bigint language plpgsql security definer set search_path = ''
as $$
declare
 v public.rrhh_registros;
 v_id bigint;
begin
 perform private.exigir_rol('RRHH');
 v := jsonb_populate_record(null::public.rrhh_registros,p_fila);
 if v.seccion = 'descansos' then
   perform 1 from public.empleados where id=v.empleado_id for no key update;
   if exists(select from public.rrhh_registros r where r.seccion='descansos' and r.empleado_id=v.empleado_id
     and r.id is distinct from p_id and r.desde<=v.hasta and r.hasta>=v.desde) then
     raise exception 'El trabajador ya tiene un descanso en esas fechas.' using errcode='22023';
   end if;
 end if;
 if p_id is null then
   insert into public.rrhh_registros(seccion,empleado_id,tipo,desde,hasta,titulo,detalle,datos,monto)
    values(v.seccion,v.empleado_id,v.tipo,v.desde,v.hasta,v.titulo,coalesce(v.detalle,''),coalesce(v.datos,'{}'),v.monto)
    returning id into v_id;
 else
   update public.rrhh_registros
      set empleado_id=v.empleado_id,tipo=v.tipo,desde=v.desde,hasta=v.hasta,titulo=v.titulo,
          detalle=coalesce(v.detalle,''),datos=coalesce(v.datos,'{}'),monto=v.monto
    where id=p_id and seccion=v.seccion returning id into v_id;
 end if;
 if v_id is null then raise exception 'El registro ya no está disponible.' using errcode='P0002'; end if;
 return v_id;
end;
$$;

create function public.rrhh_quitar_registro(p_id bigint)
returns void language plpgsql security definer set search_path = ''
as $$
begin
 perform private.exigir_rol('RRHH');
 delete from public.rrhh_registros where id=p_id;
end;
$$;
revoke all on function public.rrhh_guardar_registro(bigint,jsonb), public.rrhh_quitar_registro(bigint) from public, anon;
grant execute on function public.rrhh_guardar_registro(bigint,jsonb), public.rrhh_quitar_registro(bigint) to authenticated;
create function public.rrhh_aplicar_descansos(p_filas jsonb)
returns integer language plpgsql security definer set search_path = ''
as $$
declare fila jsonb; n integer := 0;
begin
 perform private.exigir_rol('RRHH');
 if jsonb_typeof(p_filas) is distinct from 'array' or jsonb_array_length(p_filas) not between 1 and 2000 then
   raise exception 'El plan debe llevar entre 1 y 2000 descansos.' using errcode='22023';
 end if;
 for fila in select value from jsonb_array_elements(p_filas)
   order by (value->>'empleado_id')::bigint, value->>'desde'
 loop
   perform public.rrhh_guardar_registro(null, fila || '{"seccion":"descansos","tipo":"descanso","titulo":"Descanso programado"}'::jsonb);
   n := n + 1;
 end loop;
 return n;
end;
$$;
revoke all on function public.rrhh_aplicar_descansos(jsonb) from public, anon;
grant execute on function public.rrhh_aplicar_descansos(jsonb) to authenticated;
commit;
