-- Admin panel, Phase 1: invite-only admin access (the brief's admins allowlist).
-- profiles.role stays the allowlist that RLS checks through auth.uid(). admin_invites lists the
-- email addresses that may create an account and the role each one gets. Any other sign-up is
-- refused, so the open sign-up endpoint cannot be used to create accounts.

create table public.admin_invites (
  email text primary key,
  role public.app_role not null default 'editor',
  invited_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  constraint admin_invites_email check (
    email = lower(btrim(email)) and char_length(email) <= 254
    and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$')
);

comment on table public.admin_invites is
  'Email addresses allowed to create an admin account, and the role they get. Other sign-ups are refused.';

alter table public.admin_invites enable row level security;
revoke all on public.admin_invites from anon, authenticated;
grant select, insert, update, delete on public.admin_invites to authenticated;
create policy "Admins manage invitations" on public.admin_invites for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- Normalise the address and record who sent the invitation.
create or replace function private.stamp_invite()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.email := lower(btrim(new.email));
  new.invited_by := coalesce((select auth.uid()), new.invited_by);
  return new;
end;
$$;

create trigger stamp_invite before insert on public.admin_invites
  for each row execute function private.stamp_invite();

-- A new account is only created for an invited address, and gets the invitation's role at once.
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_invite public.admin_invites;
begin
  select * into v_invite
    from public.admin_invites
   where email = lower(btrim(coalesce(new.email, '')));
  if not found then
    raise exception 'Sign-up is by invitation only.' using errcode = '42501';
  end if;

  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    v_invite.role
  )
  on conflict (id) do update set role = excluded.role;

  update public.admin_invites set accepted_at = now() where email = v_invite.email;
  return new;
end;
$$;

revoke all on function private.stamp_invite() from public, anon, authenticated;
