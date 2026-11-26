-- Roles, profiles and the helper functions that Row Level Security relies on.

-- The `private` schema is NOT exposed through the Data API, so functions defined here
-- can be used by RLS policies and triggers but can never be called over HTTP.
create schema if not exists private;
grant usage on schema private to anon, authenticated;

-- Keep updated_at current on every UPDATE.
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------
create type public.app_role as enum ('admin', 'editor');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null default '',
  full_name text not null default '',
  role public.app_role,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on column public.profiles.role is
  'admin = everything; editor = content only; NULL = signed in but no access (default for new logins).';

create trigger set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

-- Every new auth user gets a profile without a role. An admin grants access in the admin panel.
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, coalesce(new.email, ''), coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

create or replace function private.sync_user_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set email = coalesce(new.email, '') where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row execute function private.sync_user_email();

-- Never let the last admin lose the admin role (prevents locking everyone out).
create or replace function private.keep_one_admin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.role = 'admin' and new.role is distinct from 'admin' then
    if not exists (
      select 1 from public.profiles where role = 'admin' and id <> old.id
    ) then
      raise exception 'At least one admin is required.' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;

create trigger keep_one_admin
  before update of role on public.profiles
  for each row execute function private.keep_one_admin();

-- ---------------------------------------------------------------------------
-- Role helpers for RLS. SECURITY DEFINER so they can read profiles regardless of
-- the caller's own policies; wrapped as (select private.is_staff()) in policies so
-- Postgres evaluates them once per statement instead of once per row.
-- ---------------------------------------------------------------------------
create or replace function private.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role is not null
  );
$$;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

revoke all on function private.is_staff() from public;
revoke all on function private.is_admin() from public;
grant execute on function private.is_staff() to anon, authenticated;
grant execute on function private.is_admin() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Profiles RLS: users see their own profile, admins see and manage everyone.
-- Only full_name and role can ever be changed through the API.
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;

revoke all on public.profiles from anon;
revoke insert, update, delete, truncate on public.profiles from authenticated;
grant update (full_name, role) on public.profiles to authenticated;

create policy "Users read their own profile; admins read all"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));

create policy "Admins update profiles"
  on public.profiles for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));
