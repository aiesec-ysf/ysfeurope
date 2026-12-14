-- Admin panel, Phase 1: the content model the admin edits.
--   * settings the admin needs (capacity, waitlist, ages, SEO defaults, announcement, consent)
--   * editable interface copy (site_strings), menus (nav_links) and the cookie list
--   * content_version: one row whose change tells open pages to fetch fresh content
--   * length and link checks on existing content, tighter session_speakers access
-- Everything is additive: the live site keeps working unchanged.

-- ---------------------------------------------------------------------------
-- Link and text checks
-- ---------------------------------------------------------------------------
-- An external address: empty, or http(s) with a host name.
create or replace function private.is_web_url(value text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select value is not null
     and (value = '' or value ~* '^https?://[^\s/?#]+\.[^\s/?#]+[^\s]*$');
$$;

-- Where a button or menu item may point: a page of the site ("/register", "/page#part"),
-- an http(s) address or a mailto: link. Empty means "no link".
create or replace function private.is_link(value text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select value is not null and (
    value = ''
    or value ~ '^/[^\s]*$'
    or private.is_web_url(value)
    or value ~* '^mailto:[^@\s]+@[^@\s]+\.[^@\s]+$'
  );
$$;

-- Every item of a text list is at most max_length characters.
create or replace function private.texts_within(items text[], max_length integer)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(bool_and(char_length(item) <= max_length), true) from unnest(items) as item;
$$;

-- ---------------------------------------------------------------------------
-- Settings (the brief's site_settings)
-- ---------------------------------------------------------------------------
alter table public.event_settings
  add column site_name text not null default 'YouthSpeak Forum Europe',
  add column seo_description text not null default '',
  add column og_image jsonb,
  add column capacity integer,
  add column waitlist_enabled boolean not null default true,
  add column min_age smallint not null default 18,
  add column max_age smallint not null default 30,
  add column announcement_enabled boolean not null default false,
  add column announcement_text text not null default '',
  add column announcement_link text not null default '',
  add column consent_policy_version integer not null default 1,
  add column consent_reprompt_months smallint not null default 6;

alter table public.event_settings
  add constraint event_settings_site_name check (char_length(site_name) between 1 and 80),
  add constraint event_settings_seo_description check (char_length(seo_description) <= 300),
  add constraint event_settings_og_image check (private.is_image_asset(og_image)),
  add constraint event_settings_capacity check (capacity is null or capacity between 1 and 100000),
  add constraint event_settings_ages check (min_age between 0 and 120 and max_age between min_age and 120),
  add constraint event_settings_announcement
    check (char_length(announcement_text) <= 200 and private.is_link(announcement_link)),
  add constraint event_settings_consent
    check (consent_policy_version >= 1 and consent_reprompt_months between 1 and 24),
  add constraint event_settings_texts check (
    char_length(event_name) <= 120 and char_length(hero_eyebrow) <= 120
    and char_length(hero_text) <= 400 and char_length(city) <= 80
    and char_length(venue_name) <= 120 and char_length(venue_address) <= 200
    and char_length(registration_closed_message) <= 400
    and char_length(hackathon_closed_message) <= 400 and char_length(timezone) <= 64),
  add constraint event_settings_links check (
    private.is_web_url(venue_map_url) and private.is_web_url(instagram_url)
    and private.is_web_url(linkedin_url) and private.is_web_url(facebook_url)
    and private.is_link(privacy_policy_url)),
  add constraint event_settings_contact_email check (
    contact_email = ''
    or (char_length(contact_email) <= 254 and contact_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'));

comment on column public.event_settings.site_name is 'Short site name used in page titles, e.g. "Speakers · <site name>".';
comment on column public.event_settings.capacity is 'Most active registrations (pending, accepted, checked in); NULL = no limit.';
comment on column public.event_settings.waitlist_enabled is 'At capacity: true = new registrations are waitlisted, false = the form closes.';
comment on column public.event_settings.min_age is 'Youngest age allowed on the first day of the event.';
comment on column public.event_settings.max_age is 'Oldest age allowed on the first day of the event.';
comment on column public.event_settings.consent_policy_version is 'Raise it to ask every visitor for cookie consent again.';
comment on column public.event_settings.consent_reprompt_months is 'Months after which the cookie banner asks again.';

-- ---------------------------------------------------------------------------
-- Page sections (the brief's page_sections): extra typed fields per section
-- ---------------------------------------------------------------------------
alter table public.page_texts
  add column data jsonb not null default '{}'::jsonb;

alter table public.page_texts
  add constraint page_texts_data check (jsonb_typeof(data) = 'object' and pg_column_size(data) <= 20000),
  add constraint page_texts_lengths
    check (char_length(eyebrow) <= 120 and char_length(title) <= 200 and char_length(body) <= 30000);

comment on column public.page_texts.data is 'Section-specific fields (button labels and links, SEO flags), validated by the admin.';

-- ---------------------------------------------------------------------------
-- Length and link checks on the other content (all current rows pass)
-- ---------------------------------------------------------------------------
alter table public.speakers
  add constraint speakers_lengths
    check (char_length(role) <= 160 and char_length(organisation) <= 160 and char_length(bio) <= 5000),
  add constraint speakers_links check (
    private.is_web_url(linkedin_url) and private.is_web_url(instagram_url)
    and private.is_web_url(website_url));

alter table public.partners
  add constraint partners_lengths check (char_length(description) <= 3000),
  add constraint partners_links
    check (private.is_web_url(website_url) and private.is_web_url(linkedin_url));

alter table public.sessions
  add constraint sessions_lengths check (char_length(description) <= 2000 and char_length(room) <= 80);

alter table public.agenda_days
  add constraint agenda_days_label check (char_length(label) <= 80);

alter table public.faqs
  add constraint faqs_answer check (char_length(answer) <= 5000);

alter table public.gallery_photos
  add constraint gallery_photos_caption check (char_length(caption) <= 300);

alter table public.hackathon_items
  add constraint hackathon_items_lengths
    check (char_length(subtitle) <= 120 and char_length(description) <= 2000);

alter table public.partnership_packages
  add constraint partnership_packages_lengths check (
    char_length(price_label) <= 40 and char_length(summary) <= 400
    and cardinality(benefits) <= 20 and private.texts_within(benefits, 200));

alter table public.testimonials
  add constraint testimonials_lengths check (
    char_length(author_name) <= 120 and char_length(author_role) <= 120
    and char_length(organisation) <= 160);

-- ---------------------------------------------------------------------------
-- Interface copy: one row per string. The site ships a default for every key; a row here
-- replaces it. The locale column leaves room for a second language.
-- ---------------------------------------------------------------------------
create table public.site_strings (
  id uuid primary key default gen_random_uuid(),
  locale text not null default 'en',
  key text not null,
  value text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint site_strings_locale check (locale ~ '^[a-z]{2}$'),
  constraint site_strings_key
    check (char_length(key) <= 100 and key ~ '^[a-z][a-z0-9_]*(\.[a-z0-9_]+)+$'),
  constraint site_strings_value check (char_length(value) <= 2000),
  constraint site_strings_locale_key unique (locale, key)
);

comment on table public.site_strings is
  'Interface copy (buttons, labels, messages) by key, e.g. cta.register.label. Placeholders like {name} are filled in by the site.';

-- Menus: main = the header (also the footer''s Explore column), footer = the Take part column.
create table public.nav_links (
  id uuid primary key default gen_random_uuid(),
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  menu text not null constraint nav_links_menu check (menu in ('main', 'footer')),
  label text not null constraint nav_links_label check (char_length(label) between 1 and 60),
  href text not null
    constraint nav_links_href check (href <> '' and char_length(href) <= 300 and private.is_link(href))
);

-- What the site stores in the browser, per consent category, as listed in the cookie banner.
create table public.cookie_items (
  id uuid primary key default gen_random_uuid(),
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  category text not null
    constraint cookie_items_category check (category in ('necessary', 'analytics', 'external')),
  name text not null constraint cookie_items_name check (char_length(name) between 1 and 120),
  provider text not null default '' constraint cookie_items_provider check (char_length(provider) <= 120),
  storage text not null default 'local_storage'
    constraint cookie_items_storage
      check (storage in ('cookie', 'local_storage', 'session_storage', 'other')),
  purpose text not null default '' constraint cookie_items_purpose check (char_length(purpose) <= 500),
  duration text not null default '' constraint cookie_items_duration check (char_length(duration) <= 80)
);

create index nav_links_menu_idx on public.nav_links (menu, sort_order);
create index cookie_items_category_idx on public.cookie_items (category, sort_order);

-- Same access rules as the other content: anyone reads (published) rows, staff manage them.
alter table public.site_strings enable row level security;
revoke insert, update, delete, truncate on public.site_strings from anon;
revoke truncate on public.site_strings from authenticated;
create policy "Strings are public" on public.site_strings for select to anon, authenticated
  using (true);
create policy "Staff can insert" on public.site_strings for insert to authenticated
  with check ((select private.is_staff()));
create policy "Staff can update" on public.site_strings for update to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));
create policy "Staff can delete" on public.site_strings for delete to authenticated
  using ((select private.is_staff()));
create trigger set_updated_at before update on public.site_strings
  for each row execute function private.set_updated_at();

do $$
declare
  t text;
begin
  foreach t in array array['nav_links', 'cookie_items'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke insert, update, delete, truncate on public.%I from anon', t);
    execute format('revoke truncate on public.%I from authenticated', t);
    execute format(
      'create policy "Published rows are public" on public.%I for select to anon, authenticated
         using (is_published or (select private.is_staff()))', t);
    execute format(
      'create policy "Staff can insert" on public.%I for insert to authenticated
         with check ((select private.is_staff()))', t);
    execute format(
      'create policy "Staff can update" on public.%I for update to authenticated
         using ((select private.is_staff())) with check ((select private.is_staff()))', t);
    execute format(
      'create policy "Staff can delete" on public.%I for delete to authenticated
         using ((select private.is_staff()))', t);
    execute format(
      'create trigger set_updated_at before update on public.%I
         for each row execute function private.set_updated_at()', t);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Content version: any change to any content bumps it. Open pages subscribe to this one row
-- through Realtime and fetch fresh content when it changes.
-- ---------------------------------------------------------------------------
create table public.content_version (
  id smallint primary key default 1 constraint content_version_singleton check (id = 1),
  version bigint not null default 1,
  changed_at timestamptz not null default now(),
  -- Whether registration was full at the last check, so only a change of state bumps the version.
  registration_full boolean not null default false
);

insert into public.content_version (id) values (1);

alter table public.content_version enable row level security;
revoke all on public.content_version from anon, authenticated;
grant select on public.content_version to anon, authenticated;
create policy "Anyone reads the content version" on public.content_version
  for select to anon, authenticated using (true);

create or replace function private.bump_content_version()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.content_version set version = version + 1, changed_at = now() where id = 1;
  return null;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array[
    'event_settings', 'page_texts', 'site_strings', 'nav_links', 'cookie_items', 'speakers',
    'tracks', 'agenda_days', 'sessions', 'session_speakers', 'partners', 'partnership_packages',
    'gallery_photos', 'faqs', 'key_figures', 'testimonials', 'hackathon_items'
  ] loop
    -- One bump per statement, however many rows it changes (a reorder, for example).
    execute format(
      'create trigger z_bump_content_version after insert or update or delete on public.%I
         for each statement execute function private.bump_content_version()', t);
  end loop;
end;
$$;

alter publication supabase_realtime add table public.content_version;

-- ---------------------------------------------------------------------------
-- session_speakers: only links between a published session and a published speaker are
-- public (they were all readable, revealing ids of drafts).
-- ---------------------------------------------------------------------------
drop policy "Session speakers are public" on public.session_speakers;
create policy "Published session speakers are public" on public.session_speakers
  for select to anon, authenticated
  using (
    (select private.is_staff())
    or (
      exists (select 1 from public.sessions s where s.id = session_id and s.is_published)
      and exists (select 1 from public.speakers sp where sp.id = speaker_id and sp.is_published)
    )
  );

-- ---------------------------------------------------------------------------
-- Housekeeping
-- ---------------------------------------------------------------------------
-- The platform's RLS event trigger function cannot be called directly, but the API should not
-- offer it either (security advisor warning).
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;

-- Reordering now also covers menus and the cookie list.
create or replace function public.reorder_items(target_table text, ordered_ids uuid[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if target_table not in (
    'speakers', 'agenda_days', 'sessions', 'tracks', 'partners', 'gallery_photos', 'faqs',
    'partnership_packages', 'page_texts', 'key_figures', 'testimonials', 'hackathon_items',
    'nav_links', 'cookie_items'
  ) then
    raise exception 'Table % cannot be reordered', target_table using errcode = '22023';
  end if;

  execute format(
    'update public.%I as t
        set sort_order = o.ord::integer
       from unnest($1::uuid[]) with ordinality as o(id, ord)
      where t.id = o.id',
    target_table
  ) using ordered_ids;
end;
$$;
