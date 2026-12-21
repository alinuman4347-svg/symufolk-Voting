-- ════════════════════════════════════════════════════════════════════
-- Symufolk · Employee of the Year 2026 · database schema
--
-- Design principles
--   • Voter verification (vote_receipts) and ballots are separate tables
--     with NO link between them. A ballot stores only the nominee.
--   • Ballots carry no timestamp, so receipt times cannot be matched to ballots.
--   • One vote per employee is enforced by the receipts PRIMARY KEY and both
--     rows are written in one transaction inside cast_vote().
--   • Nobody (voters, admins, the anon key) can SELECT receipts or ballots.
--     Admins only see aggregates through SECURITY DEFINER functions.
--   • Every administrative change is written to audit_log by triggers.
-- ════════════════════════════════════════════════════════════════════

create extension if not exists pgcrypto;

-- ─── Types ─────────────────────────────────────────────────────────
do $$ begin
  create type public.admin_role as enum ('admin', 'super_admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.election_status as enum ('draft', 'open', 'closed');
exception when duplicate_object then null; end $$;

-- ─── Tables ────────────────────────────────────────────────────────
create table if not exists public.employees (
  id            uuid primary key default gen_random_uuid(),
  full_name     text not null check (length(trim(full_name)) between 2 and 120),
  email         text not null check (email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  designation   text not null check (length(trim(designation)) between 2 and 120),
  department    text not null check (length(trim(department)) between 2 and 120),
  joining_date  date not null,
  photo_url     text,
  is_nominee    boolean not null default false,
  is_active     boolean not null default true,
  auth_user_id  uuid unique references auth.users (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint employees_email_key unique (email)
);

create table if not exists public.admin_users (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  email       text not null unique check (email = lower(email)),
  role        public.admin_role not null default 'admin',
  created_at  timestamptz not null default now()
);

create table if not exists public.election_settings (
  id                    smallint primary key default 1 check (id = 1),
  status                public.election_status not null default 'draft',
  voting_starts_at      timestamptz,
  voting_ends_at        timestamptz,
  winner_employee_id    uuid references public.employees (id) on delete restrict,
  winner_published_at   timestamptz,
  updated_at            timestamptz not null default now(),
  constraint voting_window_valid check (
    voting_starts_at is null or voting_ends_at is null or voting_ends_at > voting_starts_at
  )
);
insert into public.election_settings (id) values (1) on conflict do nothing;

-- Verification record: WHO has voted (and when). Never WHAT they voted for.
create table if not exists public.vote_receipts (
  employee_id  uuid primary key references public.employees (id) on delete restrict,
  voted_at     timestamptz not null default now()
);

-- Ballot box: WHAT was voted for. Never WHO or WHEN.
create table if not exists public.ballots (
  id          uuid primary key default gen_random_uuid(),
  nominee_id  uuid not null references public.employees (id) on delete restrict
);
create index if not exists ballots_nominee_idx on public.ballots (nominee_id);

create table if not exists public.audit_log (
  id           bigint generated always as identity primary key,
  actor_id     uuid,
  actor_email  text,
  action       text not null,
  details      jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now()
);
create index if not exists audit_log_created_idx on public.audit_log (created_at desc);

-- ─── Helpers ───────────────────────────────────────────────────────
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;

create or replace function public.is_super_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid() and role = 'super_admin');
$$;

create or replace function public.voting_is_open() returns boolean
language sql stable security definer set search_path = public as $$
  select s.status = 'open'
     and (s.voting_starts_at is null or now() >= s.voting_starts_at)
     and (s.voting_ends_at   is null or now() <  s.voting_ends_at)
  from public.election_settings s where s.id = 1;
$$;

create or replace function public.write_audit(p_action text, p_details jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into public.audit_log (actor_id, actor_email, action, details)
  values (auth.uid(), coalesce(auth.jwt() ->> 'email', 'system'), p_action, coalesce(p_details, '{}'::jsonb));
end $$;
revoke all on function public.write_audit(text, jsonb) from public, anon, authenticated;

-- ─── Triggers ──────────────────────────────────────────────────────
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at := now(); return new; end $$;

drop trigger if exists employees_touch on public.employees;
create trigger employees_touch before update on public.employees
for each row execute function public.touch_updated_at();

-- Lock the roster once voting has opened (linking an auth account is still allowed).
create or replace function public.guard_employee_changes() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_status public.election_status;
begin
  select status into v_status from public.election_settings where id = 1;
  if v_status = 'draft' then
    return coalesce(new, old);
  end if;
  if tg_op = 'UPDATE'
     and (to_jsonb(new) - 'auth_user_id' - 'updated_at') = (to_jsonb(old) - 'auth_user_id' - 'updated_at') then
    return new;
  end if;
  raise exception 'ROSTER_LOCKED' using hint = 'Employees can only be changed before voting opens.';
end $$;

drop trigger if exists employees_guard on public.employees;
create trigger employees_guard before insert or update or delete on public.employees
for each row execute function public.guard_employee_changes();

-- Audit every roster change made by a signed-in admin.
create or replace function public.audit_employee_changes() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return coalesce(new, old); end if;   -- service-role / linking
  if tg_op = 'UPDATE'
     and (to_jsonb(new) - 'auth_user_id' - 'updated_at') = (to_jsonb(old) - 'auth_user_id' - 'updated_at') then
    return new;
  end if;
  perform public.write_audit(
    'employee.' || lower(tg_op),
    jsonb_build_object(
      'employee_id', coalesce(new.id, old.id),
      'name', coalesce(new.full_name, old.full_name),
      'changes', case when tg_op = 'UPDATE' then (
        select jsonb_object_agg(k, jsonb_build_object('from', to_jsonb(old) -> k, 'to', to_jsonb(new) -> k))
        from jsonb_object_keys(to_jsonb(new)) k
        where k not in ('updated_at', 'auth_user_id') and to_jsonb(new) -> k is distinct from to_jsonb(old) -> k
      ) end
    )
  );
  return coalesce(new, old);
end $$;

drop trigger if exists employees_audit on public.employees;
create trigger employees_audit after insert or update or delete on public.employees
for each row execute function public.audit_employee_changes();

-- Receipts and ballots are append-only.
create or replace function public.forbid_mutation() returns trigger
language plpgsql as $$ begin raise exception 'IMMUTABLE_RECORD'; end $$;

drop trigger if exists receipts_immutable on public.vote_receipts;
create trigger receipts_immutable before update or delete on public.vote_receipts
for each row execute function public.forbid_mutation();
drop trigger if exists ballots_immutable on public.ballots;
create trigger ballots_immutable before update or delete on public.ballots
for each row execute function public.forbid_mutation();
drop trigger if exists audit_immutable on public.audit_log;
create trigger audit_immutable before update or delete on public.audit_log
for each row execute function public.forbid_mutation();

-- ─── Row Level Security ────────────────────────────────────────────
alter table public.employees          enable row level security;
alter table public.admin_users        enable row level security;
alter table public.election_settings  enable row level security;
alter table public.vote_receipts      enable row level security;
alter table public.ballots            enable row level security;
alter table public.audit_log          enable row level security;

drop policy if exists employees_admin_all on public.employees;
create policy employees_admin_all on public.employees
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists admin_users_read on public.admin_users;
create policy admin_users_read on public.admin_users
  for select to authenticated using (user_id = auth.uid() or public.is_super_admin());

drop policy if exists settings_admin_read on public.election_settings;
create policy settings_admin_read on public.election_settings
  for select to authenticated using (public.is_admin());

drop policy if exists audit_admin_read on public.audit_log;
create policy audit_admin_read on public.audit_log
  for select to authenticated using (public.is_admin());

-- Explicit table grants (newer projects don't expose tables to the Data API by default).
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on public.employees to authenticated;
grant select on public.admin_users, public.election_settings, public.audit_log to authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

-- vote_receipts and ballots: RLS enabled with NO policies → no direct access at all.
revoke all on public.vote_receipts, public.ballots from anon, authenticated;
revoke insert, update, delete on public.audit_log, public.election_settings, public.admin_users from anon, authenticated;

-- ─── Public functions (anon) ───────────────────────────────────────
create or replace function public.get_public_summary()
returns table (
  total_employees int, total_nominees int, status public.election_status,
  voting_starts_at timestamptz, voting_ends_at timestamptz, voting_open boolean, winner_published boolean
) language sql stable security definer set search_path = public as $$
  select
    (select count(*)::int from public.employees where is_active),
    (select count(*)::int from public.employees where is_active and is_nominee),
    s.status, s.voting_starts_at, s.voting_ends_at, public.voting_is_open(),
    s.winner_published_at is not null and s.status = 'closed'
  from public.election_settings s where s.id = 1;
$$;

create or replace function public.get_published_winner()
returns table (id uuid, full_name text, designation text, department text, photo_url text, published_at timestamptz)
language sql stable security definer set search_path = public as $$
  select e.id, e.full_name, e.designation, e.department, e.photo_url, s.winner_published_at
  from public.election_settings s
  join public.employees e on e.id = s.winner_employee_id
  where s.id = 1 and s.status = 'closed' and s.winner_published_at is not null;
$$;

-- ─── Voter functions (authenticated employee) ──────────────────────
create or replace function public.current_employee_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from public.employees where auth_user_id = auth.uid() and is_active;
$$;

create or replace function public.get_voter_status()
returns table (employee_id uuid, full_name text, has_voted boolean)
language sql stable security definer set search_path = public as $$
  select e.id, e.full_name, exists (select 1 from public.vote_receipts r where r.employee_id = e.id)
  from public.employees e where e.auth_user_id = auth.uid() and e.is_active;
$$;

create or replace function public.get_ballot_nominees()
returns table (id uuid, full_name text, designation text, department text, joining_date date, photo_url text)
language plpgsql stable security definer set search_path = public as $$
begin
  if public.current_employee_id() is null and not public.is_admin() then
    raise exception 'NOT_REGISTERED';
  end if;
  return query
    select e.id, e.full_name, e.designation, e.department, e.joining_date, e.photo_url
    from public.employees e where e.is_active and e.is_nominee;
end $$;

create or replace function public.cast_vote(p_nominee_id uuid) returns void
language plpgsql volatile security definer set search_path = public as $$
declare v_voter uuid;
begin
  v_voter := public.current_employee_id();
  if v_voter is null then raise exception 'NOT_REGISTERED'; end if;
  if not public.voting_is_open() then raise exception 'VOTING_CLOSED'; end if;
  if p_nominee_id = v_voter then raise exception 'SELF_VOTE'; end if;
  if not exists (select 1 from public.employees where id = p_nominee_id and is_nominee and is_active) then
    raise exception 'INVALID_NOMINEE';
  end if;

  -- Serialise per voter and rely on the PRIMARY KEY for duplicate prevention.
  begin
    insert into public.vote_receipts (employee_id) values (v_voter);
  exception when unique_violation then
    raise exception 'ALREADY_VOTED';
  end;
  insert into public.ballots (nominee_id) values (p_nominee_id);
end $$;

-- ─── Admin functions ───────────────────────────────────────────────
create or replace function public.get_admin_overview()
returns table (
  total_employees int, total_nominees int, total_votes int, status public.election_status,
  voting_starts_at timestamptz, voting_ends_at timestamptz, voting_open boolean,
  winner_employee_id uuid, winner_published_at timestamptz, results_visible boolean
) language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  return query
    select
      (select count(*)::int from public.employees where is_active),
      (select count(*)::int from public.employees where is_active and is_nominee),
      (select count(*)::int from public.vote_receipts),
      s.status, s.voting_starts_at, s.voting_ends_at, public.voting_is_open(),
      s.winner_employee_id, s.winner_published_at,
      (public.is_super_admin() or s.status = 'closed')
    from public.election_settings s where s.id = 1;
end $$;

-- Aggregate results only. Live results are restricted to super admins;
-- ordinary admins can see them once voting is closed.
create or replace function public.get_results()
returns table (nominee_id uuid, full_name text, designation text, department text, photo_url text, votes int)
language plpgsql stable security definer set search_path = public as $$
declare v_status public.election_status;
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  select status into v_status from public.election_settings where id = 1;
  if not (public.is_super_admin() or v_status = 'closed') then raise exception 'RESULTS_SEALED'; end if;
  return query
    select e.id, e.full_name, e.designation, e.department, e.photo_url,
           (select count(*)::int from public.ballots b where b.nominee_id = e.id)
    from public.employees e where e.is_nominee
    order by 6 desc, e.full_name;
end $$;

-- Participation analytics: turnout per day and per department (no choices).
create or replace function public.get_participation()
returns table (bucket text, kind text, voted int, total int)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  return query
    select to_char(date_trunc('day', r.voted_at), 'YYYY-MM-DD'), 'day'::text, count(*)::int, 0
    from public.vote_receipts r group by 1
    union all
    select e.department, 'department'::text,
           count(r.employee_id)::int, count(*)::int
    from public.employees e left join public.vote_receipts r on r.employee_id = e.id
    where e.is_active group by e.department;
end $$;

create or replace function public.update_voting_window(p_starts timestamptz, p_ends timestamptz)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  if p_starts is not null and p_ends is not null and p_ends <= p_starts then raise exception 'INVALID_WINDOW'; end if;
  update public.election_settings set voting_starts_at = p_starts, voting_ends_at = p_ends, updated_at = now() where id = 1;
  perform public.write_audit('election.window_updated', jsonb_build_object('starts_at', p_starts, 'ends_at', p_ends));
end $$;

create or replace function public.set_election_status(p_status public.election_status)
returns void language plpgsql security definer set search_path = public as $$
declare s public.election_settings;
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  select * into s from public.election_settings where id = 1 for update;
  if p_status = s.status then return; end if;
  if p_status = 'draft' and exists (select 1 from public.vote_receipts) then raise exception 'VOTES_ALREADY_CAST'; end if;
  if s.winner_published_at is not null then raise exception 'WINNER_ALREADY_PUBLISHED'; end if;
  if p_status = 'open' and not exists (select 1 from public.employees where is_nominee and is_active) then
    raise exception 'NO_NOMINEES';
  end if;
  update public.election_settings set status = p_status, updated_at = now() where id = 1;
  perform public.write_audit('election.status_changed', jsonb_build_object('from', s.status, 'to', p_status));
end $$;

create or replace function public.publish_winner(p_employee_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare s public.election_settings;
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  select * into s from public.election_settings where id = 1 for update;
  if s.status <> 'closed' then raise exception 'VOTING_NOT_CLOSED'; end if;
  if not exists (select 1 from public.employees where id = p_employee_id and is_nominee) then
    raise exception 'INVALID_NOMINEE';
  end if;
  update public.election_settings
     set winner_employee_id = p_employee_id, winner_published_at = now(), updated_at = now()
   where id = 1;
  perform public.write_audit('winner.published',
    jsonb_build_object('employee_id', p_employee_id,
                       'name', (select full_name from public.employees where id = p_employee_id)));
end $$;

create or replace function public.unpublish_winner()
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_super_admin() then raise exception 'FORBIDDEN'; end if;
  update public.election_settings set winner_employee_id = null, winner_published_at = null, updated_at = now() where id = 1;
  perform public.write_audit('winner.unpublished', '{}'::jsonb);
end $$;

-- Lets server actions record admin-only events (exports, imports, uploads).
create or replace function public.log_admin_action(p_action text, p_details jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  if p_action !~ '^[a-z_]+\.[a-z_]+$' then raise exception 'INVALID_ACTION'; end if;
  perform public.write_audit(p_action, p_details);
end $$;

-- ─── Function grants ───────────────────────────────────────────────
revoke execute on all functions in schema public from public, anon;
grant execute on function public.get_public_summary()   to anon, authenticated;
grant execute on function public.get_published_winner() to anon, authenticated;
grant execute on function
  public.is_admin(), public.is_super_admin(), public.voting_is_open(), public.current_employee_id(),
  public.get_voter_status(), public.get_ballot_nominees(), public.cast_vote(uuid),
  public.get_admin_overview(), public.get_results(), public.get_participation(),
  public.update_voting_window(timestamptz, timestamptz), public.set_election_status(public.election_status),
  public.publish_winner(uuid), public.unpublish_winner(), public.log_admin_action(text, jsonb)
to authenticated;

-- ─── Storage: employee photographs ─────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('employee-photos', 'employee-photos', true, 4194304, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "employee photos admin write" on storage.objects;
create policy "employee photos admin write" on storage.objects
  for insert to authenticated with check (bucket_id = 'employee-photos' and public.is_admin());
drop policy if exists "employee photos admin update" on storage.objects;
create policy "employee photos admin update" on storage.objects
  for update to authenticated using (bucket_id = 'employee-photos' and public.is_admin());
drop policy if exists "employee photos admin delete" on storage.objects;
create policy "employee photos admin delete" on storage.objects
  for delete to authenticated using (bucket_id = 'employee-photos' and public.is_admin());

-- ─── Hardening: trigger functions are never callable through the API ─
alter function public.touch_updated_at() set search_path = public;
alter function public.forbid_mutation() set search_path = public;
revoke execute on function public.touch_updated_at(), public.forbid_mutation(),
  public.guard_employee_changes(), public.audit_employee_changes()
  from public, anon, authenticated;
