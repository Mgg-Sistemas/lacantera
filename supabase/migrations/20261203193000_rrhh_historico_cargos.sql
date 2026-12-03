begin;

create function public.rrhh_historico_cargos(p_ids bigint[])
returns table(fecha timestamptz, empleado_id bigint, anterior text, nuevo text, departamento text, motivo text, registrado_por text)
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.exigir_usuario_activo();
  if not private.tiene_permiso('NOMINA', 'LECTURA') then
    raise exception 'Se requiere permiso de lectura de Nómina.' using errcode = '42501';
  end if;
  return query
    select a.ocurrido_en, a.fila_id::bigint, a.antes->>'cargo', a.despues->>'cargo',
           a.despues->>'departamento', a.motivo, coalesce(nullif(a.nombre, ''), a.usuario)
      from public.v_auditoria a
     where a.tabla = 'empleados' and a.operacion = 'UPDATE'
       and a.fila_id = any(array(select id::text from unnest(p_ids) id))
       and (a.antes->>'cargo') is distinct from (a.despues->>'cargo')
     order by a.ocurrido_en desc, a.id desc;
end;
$$;

revoke all on function public.rrhh_historico_cargos(bigint[]) from public, anon;
grant execute on function public.rrhh_historico_cargos(bigint[]) to authenticated;

commit;
