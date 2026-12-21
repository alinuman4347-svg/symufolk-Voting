-- Personal PINs for name sign-in. Only the server (service role) can set or check them.
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.employee_pins (
  employee_id     uuid primary key references public.employees (id) on delete cascade,
  pin_hash        text not null,
  failed_attempts int  not null default 0,
  locked_until    timestamptz,
  updated_at      timestamptz not null default now()
);
alter table public.employee_pins enable row level security;   -- no policies: invisible to anon/authenticated
revoke all on public.employee_pins from anon, authenticated;
grant all on public.employee_pins to service_role;

-- Returns 'ok', 'bad', 'locked' or 'no_pin'. 5 wrong tries lock the name for 15 minutes.
create or replace function public.verify_employee_pin(p_employee_id uuid, p_pin text)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare r public.employee_pins;
begin
  select * into r from public.employee_pins where employee_id = p_employee_id for update;
  if not found then return 'no_pin'; end if;
  if r.locked_until is not null and r.locked_until > now() then return 'locked'; end if;
  if r.pin_hash = extensions.crypt(p_pin, r.pin_hash) then
    update public.employee_pins set failed_attempts = 0, locked_until = null where employee_id = p_employee_id;
    return 'ok';
  end if;
  update public.employee_pins
     set failed_attempts = case when r.failed_attempts + 1 >= 5 then 0 else r.failed_attempts + 1 end,
         locked_until    = case when r.failed_attempts + 1 >= 5 then now() + interval '15 minutes' else null end
   where employee_id = p_employee_id;
  return case when r.failed_attempts + 1 >= 5 then 'locked' else 'bad' end;
end $$;

create or replace function public.set_employee_pin(p_employee_id uuid, p_pin text)
returns void language sql security definer set search_path = public, extensions as $$
  insert into public.employee_pins (employee_id, pin_hash)
  values (p_employee_id, extensions.crypt(p_pin, extensions.gen_salt('bf', 8)))
  on conflict (employee_id) do update
    set pin_hash = excluded.pin_hash, failed_attempts = 0, locked_until = null, updated_at = now();
$$;

revoke execute on function public.verify_employee_pin(uuid, text) from public, anon, authenticated;
revoke execute on function public.set_employee_pin(uuid, text) from public, anon, authenticated;
grant execute on function public.verify_employee_pin(uuid, text) to service_role;
grant execute on function public.set_employee_pin(uuid, text) to service_role;
