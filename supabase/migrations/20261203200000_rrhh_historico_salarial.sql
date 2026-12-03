create function public.rrhh_historico_salarial(p_ids bigint[])
returns table(fecha timestamptz, empleado_id bigint, anterior text, nuevo text, motivo text, registrado_por text)
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.exigir_rol('RRHH');
  return query
    select a.ocurrido_en, a.fila_id::bigint,
      concat_ws(' ', a.antes->>'moneda_salario', a.antes->>'salario_base'),
      concat_ws(' ', a.despues->>'moneda_salario', a.despues->>'salario_base'),
      a.motivo, coalesce(nullif(a.nombre, ''), a.usuario)
    from public.v_auditoria a
    where a.tabla='empleados' and a.operacion='UPDATE'
      and a.fila_id=any(array(select id::text from unnest(p_ids) id))
      and (a.antes->>'salario_base', a.antes->>'moneda_salario')
        is distinct from (a.despues->>'salario_base', a.despues->>'moneda_salario')
    order by a.ocurrido_en desc, a.id desc;
end;
$$;
revoke all on function public.rrhh_historico_salarial(bigint[]) from public, anon;
grant execute on function public.rrhh_historico_salarial(bigint[]) to authenticated;
