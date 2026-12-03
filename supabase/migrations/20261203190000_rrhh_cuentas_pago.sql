begin;

create table if not exists public.empleado_cuentas_pago (
  empleado_id bigint primary key references public.empleados(id) on delete cascade,
  cuentas jsonb not null check (jsonb_typeof(cuentas) = 'array')
);

alter table public.empleado_cuentas_pago enable row level security;
revoke all on public.empleado_cuentas_pago from public, anon, authenticated;
grant select on public.empleado_cuentas_pago to authenticated;
create policy empleado_cuentas_pago_lectura on public.empleado_cuentas_pago
  for select to authenticated using ((select private.tiene_permiso('NOMINA', 'LECTURA')));

create function public.guardar_cuentas_pago_empleado(p_empleado_id bigint, p_cuentas jsonb, p_anterior jsonb)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_actual jsonb;
begin
  perform private.exigir_rol('RRHH');
  if jsonb_typeof(p_cuentas) is distinct from 'array' or jsonb_array_length(p_cuentas) > 30 then
    raise exception 'La lista de formas de pago no es válida.' using errcode = '22023';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_cuentas) c
     where jsonb_typeof(c) <> 'object' or nullif(c->>'id','') is null
        or coalesce(c->>'tipo','') not in ('pago_movil','transferencia','binance','trc20')
  ) or (select count(distinct c->>'id') from jsonb_array_elements(p_cuentas) c) <> jsonb_array_length(p_cuentas)
    or (select count(*) from jsonb_array_elements(p_cuentas) c where c->'principal' = 'true'::jsonb)
       <> least(jsonb_array_length(p_cuentas), 1) then
    raise exception 'Revisa los métodos y la forma de pago principal.' using errcode = '22023';
  end if;

  perform 1 from public.empleados where id = p_empleado_id for no key update;
  if not found then
    raise exception 'Ese trabajador no existe.' using errcode = 'P0002';
  end if;
  select cuentas into v_actual from public.empleado_cuentas_pago where empleado_id = p_empleado_id;
  if coalesce(v_actual, '[]'::jsonb) is distinct from p_anterior then
    raise exception 'Otra persona cambió las cuentas. Recarga la ficha antes de guardar.' using errcode = '40001';
  end if;
  insert into public.empleado_cuentas_pago(empleado_id, cuentas) values (p_empleado_id, p_cuentas)
    on conflict (empleado_id) do update set cuentas = excluded.cuentas;
end;
$$;
revoke all on function public.guardar_cuentas_pago_empleado(bigint,jsonb,jsonb) from public, anon;
grant execute on function public.guardar_cuentas_pago_empleado(bigint,jsonb,jsonb) to authenticated;

commit;
