-- Form submissions: anyone may INSERT, nobody without a staff role may ever read them back.
--
-- Defence in depth:
--   * table privileges: anon can only INSERT, and only the listed columns
--   * RLS: insert allowed (registrations only while open), select for staff only
--   * CHECK constraints: consent, field lengths, email format
--   * triggers: a filled-in honeypot is accepted silently and discarded; registering twice with
--     the same email is accepted silently without a duplicate row (and without revealing it)

create table public.registrations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  full_name text not null check (char_length(btrim(full_name)) between 2 and 120),
  email text not null
    check (char_length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  organisation text not null check (char_length(btrim(organisation)) between 2 and 160),
  city text not null check (char_length(btrim(city)) between 1 and 120),
  consent boolean not null check (consent),
  honeypot text
);

create unique index registrations_email_key on public.registrations (email);

create table public.hackathon_applications (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  full_name text not null check (char_length(btrim(full_name)) between 2 and 120),
  email text not null
    check (char_length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  organisation text not null check (char_length(btrim(organisation)) between 2 and 160),
  city text not null check (char_length(btrim(city)) between 1 and 120),
  team_name text not null default '' check (char_length(team_name) <= 120),
  motivation text not null default '' check (char_length(motivation) <= 1500),
  consent boolean not null check (consent),
  honeypot text
);

create unique index hackathon_applications_email_key on public.hackathon_applications (email);

create table public.partner_inquiries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  company text not null check (char_length(btrim(company)) between 2 and 160),
  contact_name text not null check (char_length(btrim(contact_name)) between 2 and 120),
  email text not null
    check (char_length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone text not null default '' check (char_length(phone) <= 40),
  package_interest text not null default '' check (char_length(package_interest) <= 120),
  message text not null check (char_length(btrim(message)) between 2 and 3000),
  honeypot text
);

create index partner_inquiries_created_idx on public.partner_inquiries (created_at desc);
create index registrations_created_idx on public.registrations (created_at desc);
create index hackathon_applications_created_idx on public.hackathon_applications (created_at desc);

-- ---------------------------------------------------------------------------
-- Screening triggers (run before RLS checks; returning NULL skips the row silently)
-- Trigger names are prefixed a_/b_ because same-event triggers fire in name order.
-- ---------------------------------------------------------------------------
create or replace function private.screen_submission()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(new.honeypot, '') <> '' then
    return null; -- bot: pretend success, store nothing
  end if;
  new.honeypot := null;
  new.email := lower(btrim(new.email));
  new.created_at := now();
  return new;
end;
$$;

create or replace function private.skip_duplicate_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  already_there boolean;
begin
  execute format('select exists (select 1 from %I.%I where email = $1)', tg_table_schema, tg_table_name)
    into already_there
    using new.email;
  if already_there then
    return null; -- same person submitting twice: keep the first row
  end if;
  return new;
end;
$$;

create trigger a_screen_submission before insert on public.registrations
  for each row execute function private.screen_submission();
create trigger b_skip_duplicate_email before insert on public.registrations
  for each row execute function private.skip_duplicate_email();

create trigger a_screen_submission before insert on public.hackathon_applications
  for each row execute function private.screen_submission();
create trigger b_skip_duplicate_email before insert on public.hackathon_applications
  for each row execute function private.skip_duplicate_email();

create trigger a_screen_submission before insert on public.partner_inquiries
  for each row execute function private.screen_submission();

-- ---------------------------------------------------------------------------
-- Privileges and RLS
-- ---------------------------------------------------------------------------
alter table public.registrations enable row level security;
alter table public.hackathon_applications enable row level security;
alter table public.partner_inquiries enable row level security;

revoke all on public.registrations from anon, authenticated;
revoke all on public.hackathon_applications from anon, authenticated;
revoke all on public.partner_inquiries from anon, authenticated;

grant insert (full_name, email, organisation, city, consent, honeypot)
  on public.registrations to anon, authenticated;
grant insert (full_name, email, organisation, city, team_name, motivation, consent, honeypot)
  on public.hackathon_applications to anon, authenticated;
grant insert (company, contact_name, email, phone, package_interest, message, honeypot)
  on public.partner_inquiries to anon, authenticated;

grant select, delete on public.registrations to authenticated;
grant select, delete on public.hackathon_applications to authenticated;
grant select, delete on public.partner_inquiries to authenticated;

create policy "Visitors can register while registration is open"
  on public.registrations for insert to anon, authenticated
  with check ((select s.registration_open from public.event_settings s where s.id = 1));
create policy "Staff read registrations"
  on public.registrations for select to authenticated using ((select private.is_staff()));
create policy "Admins delete registrations"
  on public.registrations for delete to authenticated using ((select private.is_admin()));

create policy "Visitors can apply while applications are open"
  on public.hackathon_applications for insert to anon, authenticated
  with check ((select s.hackathon_open from public.event_settings s where s.id = 1));
create policy "Staff read hackathon applications"
  on public.hackathon_applications for select to authenticated using ((select private.is_staff()));
create policy "Admins delete hackathon applications"
  on public.hackathon_applications for delete to authenticated using ((select private.is_admin()));

create policy "Visitors can send partner inquiries"
  on public.partner_inquiries for insert to anon, authenticated with check (true);
create policy "Staff read partner inquiries"
  on public.partner_inquiries for select to authenticated using ((select private.is_staff()));
create policy "Admins delete partner inquiries"
  on public.partner_inquiries for delete to authenticated using ((select private.is_admin()));
