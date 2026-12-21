-- Voters sign in by picking their name (no secret). Admin rights must therefore come only
-- from a session that was created with the admin's password, never from a name sign-in.
create or replace function public.admin_session() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(
    exists (
      select 1 from jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]'::jsonb)) a
      where a ->> 'method' = 'password'
    ), false);
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select public.admin_session()
     and exists (select 1 from public.admin_users where user_id = auth.uid());
$$;

create or replace function public.is_super_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select public.admin_session()
     and exists (select 1 from public.admin_users where user_id = auth.uid() and role = 'super_admin');
$$;

revoke execute on function public.admin_session() from public, anon;
grant execute on function public.admin_session() to authenticated;
