-- Admin panel, Phase 1: registrations and partnership inquiries as the admin manages them.
--   * registrations get the fields of the final form (decided 2026-12-04): country, occupation
--     (student, young professional, job seeker, other), date of birth (18 to 30 on the first
--     day), how they join (alone, group of 2-4, full team of 5) with a team name, dietary and
--     accessibility needs, how they heard about the forum, and where the visit came from
--   * both get a status workflow, admin notes and a consent timestamp
--   * the database enforces capacity and the waitlist, and rate-limits submissions
--   * hackathon_applications (unused) stops accepting submissions; the empty table stays
-- Both tables are empty, so the new required columns need no defaults.

-- ---------------------------------------------------------------------------
-- Registrations
-- ---------------------------------------------------------------------------
alter table public.registrations
  add column updated_at timestamptz not null default now(),
  add column country text not null,
  add column occupation text not null,
  add column date_of_birth date not null,
  add column participation text not null,
  add column team_name text not null default '',
  add column dietary_needs text not null default '',
  add column accessibility_needs text not null default '',
  add column heard_from text not null default '',
  add column referrer_domain text not null default '',
  add column utm_source text not null default '',
  add column utm_medium text not null default '',
  add column utm_campaign text not null default '',
  add column status text not null default 'pending',
  add column status_changed_at timestamptz,
  add column checked_in_at timestamptz,
  add column admin_notes text not null default '',
  add column consent_timestamp timestamptz,
  add column consent_policy_version integer;

alter table public.registrations
  add constraint registrations_country check (country ~ '^[A-Z]{2}$'),
  add constraint registrations_occupation
    check (occupation in ('student', 'young_professional', 'job_seeker', 'other')),
  add constraint registrations_date_of_birth
    check (date_of_birth between date '1900-01-01' and date '2100-01-01'),
  add constraint registrations_participation check (participation in ('alone', 'group', 'team')),
  add constraint registrations_team_name check (
    (participation = 'alone' and team_name = '')
    or (participation <> 'alone' and char_length(btrim(team_name)) between 2 and 80)),
  add constraint registrations_texts check (
    char_length(dietary_needs) <= 300 and char_length(accessibility_needs) <= 300
    and char_length(heard_from) <= 80 and char_length(admin_notes) <= 5000),
  add constraint registrations_source check (
    char_length(referrer_domain) <= 120 and char_length(utm_source) <= 120
    and char_length(utm_medium) <= 120 and char_length(utm_campaign) <= 120),
  add constraint registrations_status
    check (status in ('pending', 'accepted', 'waitlisted', 'rejected', 'checked_in'));

create index registrations_status_idx on public.registrations (status);
create index registrations_country_idx on public.registrations (country);
create index registrations_team_idx on public.registrations (lower(team_name)) where team_name <> '';

comment on column public.registrations.organisation is 'University or organisation.';
comment on column public.registrations.participation is 'alone, group (2 to 4 people) or team (5). Group and team members each register with the same team name.';
comment on column public.registrations.status is 'pending, accepted, waitlisted, rejected or checked_in (event day).';
comment on column public.registrations.consent is 'Privacy consent given (the brief''s consent_given).';

-- ---------------------------------------------------------------------------
-- Partnership inquiries (the brief's partnership_inquiries)
-- ---------------------------------------------------------------------------
alter table public.partner_inquiries
  add column updated_at timestamptz not null default now(),
  add column consent boolean not null,
  add column consent_timestamp timestamptz,
  add column consent_policy_version integer,
  add column status text not null default 'new',
  add column status_changed_at timestamptz,
  add column read_at timestamptz,
  add column admin_notes text not null default '',
  add column referrer_domain text not null default '',
  add column utm_source text not null default '',
  add column utm_medium text not null default '',
  add column utm_campaign text not null default '';

alter table public.partner_inquiries
  add constraint partner_inquiries_consent check (consent),
  add constraint partner_inquiries_status
    check (status in ('new', 'contacted', 'negotiating', 'confirmed', 'declined')),
  add constraint partner_inquiries_notes check (char_length(admin_notes) <= 5000),
  add constraint partner_inquiries_source check (
    char_length(referrer_domain) <= 120 and char_length(utm_source) <= 120
    and char_length(utm_medium) <= 120 and char_length(utm_campaign) <= 120);

create index partner_inquiries_status_idx on public.partner_inquiries (status);
create index partner_inquiries_unread_idx on public.partner_inquiries (created_at desc)
  where read_at is null;

comment on column public.partner_inquiries.status is 'new, contacted, negotiating, confirmed or declined.';
comment on column public.partner_inquiries.read_at is 'When the inquiry was first opened in the admin; NULL = unread.';

-- ---------------------------------------------------------------------------
-- Triggers. Insert triggers fire in name order:
--   a_rate_limit → a_screen_submission → b_skip_duplicate_email → c_prepare_*
-- ---------------------------------------------------------------------------
-- Generous per-network limits: a campus or an office can share one address.
create or replace function private.rate_limit_submission()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_table_name = 'registrations' then
    perform private.enforce_rate_limit('registrations', 30, 60);
  else
    perform private.enforce_rate_limit(tg_table_name, 10, 60);
  end if;
  return new;
end;
$$;

create trigger a_rate_limit before insert on public.registrations
  for each row execute function private.rate_limit_submission();
create trigger a_rate_limit before insert on public.partner_inquiries
  for each row execute function private.rate_limit_submission();

-- Server-side fields, eligibility (age on the first day) and capacity.
create or replace function private.prepare_registration()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_settings public.event_settings;
  v_first_day date;
  v_age integer;
  v_active integer;
begin
  select * into v_settings from public.event_settings where id = 1;

  -- Set by the server, whatever the visitor sent.
  new.status := 'pending';
  new.status_changed_at := null;
  new.checked_in_at := null;
  new.admin_notes := '';
  new.updated_at := now();
  new.consent_timestamp := now();
  new.consent_policy_version := v_settings.consent_policy_version;

  new.full_name := btrim(new.full_name);
  new.organisation := btrim(new.organisation);
  new.city := btrim(new.city);
  new.country := upper(btrim(new.country));
  new.team_name := case when new.participation = 'alone' then '' else btrim(new.team_name) end;

  if v_settings.starts_at is not null then
    v_first_day := (v_settings.starts_at at time zone v_settings.timezone)::date;
    v_age := extract(year from age(v_first_day, new.date_of_birth))::integer;
    if v_age < v_settings.min_age or v_age > v_settings.max_age then
      raise exception 'age_out_of_range'
        using errcode = '23514',
              hint = format('Participants must be %s to %s years old on %s.',
                            v_settings.min_age, v_settings.max_age, v_first_day);
    end if;
  end if;

  -- Past capacity, new registrations join the waitlist, or are refused without one.
  if v_settings.capacity is not null then
    perform pg_advisory_xact_lock(hashtext('ysf.registration_capacity'));
    select count(*) into v_active
      from public.registrations
     where status in ('pending', 'accepted', 'checked_in');
    if v_active >= v_settings.capacity then
      if v_settings.waitlist_enabled then
        new.status := 'waitlisted';
      else
        raise exception 'registration_full' using errcode = 'P0001', hint = 'Registration is full.';
      end if;
    end if;
  end if;

  return new;
end;
$$;

create trigger c_prepare_registration before insert on public.registrations
  for each row execute function private.prepare_registration();

create or replace function private.prepare_partner_inquiry()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.status := 'new';
  new.status_changed_at := null;
  new.read_at := null;
  new.admin_notes := '';
  new.updated_at := now();
  new.consent_timestamp := now();
  new.consent_policy_version :=
    (select s.consent_policy_version from public.event_settings s where s.id = 1);
  new.company := btrim(new.company);
  new.contact_name := btrim(new.contact_name);
  new.phone := btrim(new.phone);
  new.message := btrim(new.message);
  return new;
end;
$$;

create trigger c_prepare_partner_inquiry before insert on public.partner_inquiries
  for each row execute function private.prepare_partner_inquiry();

-- On update: keep the email normalised and time-stamp status changes.
create or replace function private.track_submission_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.email := lower(btrim(new.email));
  new.updated_at := now();
  if new.status is distinct from old.status then
    new.status_changed_at := now();
    if tg_table_name = 'registrations' then
      new.checked_in_at := case when new.status = 'checked_in' then now() end;
    end if;
  end if;
  return new;
end;
$$;

create trigger track_submission_update before update on public.registrations
  for each row execute function private.track_submission_update();
create trigger track_submission_update before update on public.partner_inquiries
  for each row execute function private.track_submission_update();

-- ---------------------------------------------------------------------------
-- Privileges and policies
-- ---------------------------------------------------------------------------
grant insert (
  country, occupation, date_of_birth, participation, team_name, dietary_needs,
  accessibility_needs, heard_from, referrer_domain, utm_source, utm_medium, utm_campaign
) on public.registrations to anon, authenticated;

grant insert (consent, referrer_domain, utm_source, utm_medium, utm_campaign)
  on public.partner_inquiries to anon, authenticated;

-- Staff triage submissions and correct personal details on request (right to rectification).
grant update (
  full_name, email, organisation, city, country, occupation, date_of_birth, participation,
  team_name, dietary_needs, accessibility_needs, heard_from, status, admin_notes
) on public.registrations to authenticated;

grant update (company, contact_name, email, phone, package_interest, status, read_at, admin_notes)
  on public.partner_inquiries to authenticated;

create policy "Staff update registrations" on public.registrations for update to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));
create policy "Staff update partner inquiries" on public.partner_inquiries for update to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));

-- The old hackathon form: registering for the forum includes the hackathon (2026-11-30).
drop policy "Visitors can apply while applications are open" on public.hackathon_applications;
revoke insert on public.hackathon_applications from anon, authenticated;
comment on table public.hackathon_applications is
  'Unused since 2026-11-30 (registration includes the hackathon). Kept empty and closed to submissions.';

-- ---------------------------------------------------------------------------
-- Registration state for the public form, and live updates when it changes
-- ---------------------------------------------------------------------------
create or replace function public.registration_state()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'open', s.registration_open,
    'full', coalesce(
      s.capacity is not null and (
        select count(*) from public.registrations r
         where r.status in ('pending', 'accepted', 'checked_in')
      ) >= s.capacity,
      false),
    'waitlist', s.waitlist_enabled
  )
  from public.event_settings s
  where s.id = 1;
$$;

revoke all on function public.registration_state() from public;
grant execute on function public.registration_state() to anon, authenticated;

-- When registration becomes full (or has room again), bump the content version so open pages
-- switch the form to the waitlist or closed message at once. Only a change of state bumps it.
create or replace function private.sync_registration_full()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_full boolean := coalesce((public.registration_state() ->> 'full')::boolean, false);
begin
  update public.content_version
     set registration_full = v_full, version = version + 1, changed_at = now()
   where id = 1 and registration_full is distinct from v_full;
  return null;
end;
$$;

create trigger z_sync_registration_full
  after insert or delete or update of status on public.registrations
  for each statement execute function private.sync_registration_full();
create trigger z_sync_registration_full
  after update of capacity, waitlist_enabled on public.event_settings
  for each statement execute function private.sync_registration_full();

-- New submissions appear live in the admin (staff only, through RLS).
alter publication supabase_realtime add table public.registrations, public.partner_inquiries;

-- ---------------------------------------------------------------------------
-- GDPR: everything stored about one email address, and deleting it
-- ---------------------------------------------------------------------------
create or replace function public.admin_person_data(person_email text)
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  v_email text := lower(btrim(person_email));
begin
  if not (select private.is_staff()) then
    raise exception 'Only the admin team can look up personal data.' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'email', v_email,
    'registrations', coalesce((
      select jsonb_agg(to_jsonb(r) - 'honeypot' order by r.created_at)
        from public.registrations r where r.email = v_email), '[]'::jsonb),
    'partner_inquiries', coalesce((
      select jsonb_agg(to_jsonb(p) - 'honeypot' order by p.created_at)
        from public.partner_inquiries p where p.email = v_email), '[]'::jsonb),
    'hackathon_applications', coalesce((
      select jsonb_agg(to_jsonb(h) - 'honeypot' order by h.created_at)
        from public.hackathon_applications h where h.email = v_email), '[]'::jsonb)
  );
end;
$$;

create or replace function public.admin_delete_person(person_email text)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_email text := lower(btrim(person_email));
  v_registrations integer;
  v_inquiries integer;
  v_applications integer;
begin
  if not (select private.is_admin()) then
    raise exception 'Only admins can delete personal data.' using errcode = '42501';
  end if;
  delete from public.registrations where email = v_email;
  get diagnostics v_registrations = row_count;
  delete from public.partner_inquiries where email = v_email;
  get diagnostics v_inquiries = row_count;
  delete from public.hackathon_applications where email = v_email;
  get diagnostics v_applications = row_count;
  return jsonb_build_object(
    'registrations', v_registrations,
    'partner_inquiries', v_inquiries,
    'hackathon_applications', v_applications
  );
end;
$$;

revoke all on function public.admin_person_data(text) from public, anon;
revoke all on function public.admin_delete_person(text) from public, anon;
grant execute on function public.admin_person_data(text) to authenticated;
grant execute on function public.admin_delete_person(text) to authenticated;

revoke all on function private.rate_limit_submission() from public, anon, authenticated;
revoke all on function private.prepare_registration() from public, anon, authenticated;
revoke all on function private.prepare_partner_inquiry() from public, anon, authenticated;
revoke all on function private.track_submission_update() from public, anon, authenticated;
revoke all on function private.sync_registration_full() from public, anon, authenticated;
