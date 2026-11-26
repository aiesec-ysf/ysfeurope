-- Public content tables.
--
-- Every content table has: id, sort_order, is_published, created_at, updated_at.
-- Images are stored as jsonb "image assets":
--   {"bucket": "speakers", "path": "f3c1…", "widths": [480, 960], "width": 960, "height": 1200, "alt": "…"}
-- The site loads <bucket>/<path>-<width>.webp for each width in `widths`.

create or replace function private.is_image_asset(img jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select img is null or (
    jsonb_typeof(img) = 'object'
    and (img ->> 'bucket') in ('speakers', 'partners', 'gallery', 'site')
    and coalesce(img ->> 'path', '') <> ''
    and jsonb_typeof(img -> 'widths') = 'array'
    and jsonb_typeof(img -> 'width') = 'number'
    and jsonb_typeof(img -> 'height') = 'number'
  );
$$;

-- ---------------------------------------------------------------------------
-- Event settings: a single row (id = 1), edited by admins only.
-- ---------------------------------------------------------------------------
create table public.event_settings (
  id smallint primary key default 1 constraint event_settings_singleton check (id = 1),
  event_name text not null default '',
  hero_eyebrow text not null default '',
  hero_text text not null default '',
  hero_image jsonb constraint event_settings_hero_image check (private.is_image_asset(hero_image)),
  starts_at timestamptz,
  ends_at timestamptz,
  timezone text not null default 'Europe/Brussels',
  city text not null default '',
  venue_name text not null default '',
  venue_address text not null default '',
  venue_map_url text not null default '',
  registration_open boolean not null default true,
  registration_closed_message text not null default '',
  hackathon_open boolean not null default true,
  hackathon_closed_message text not null default '',
  organiser_name text not null default 'AIESEC',
  contact_email text not null default '',
  instagram_url text not null default '',
  linkedin_url text not null default '',
  facebook_url text not null default '',
  privacy_policy_url text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint event_settings_dates check (ends_at is null or starts_at is null or ends_at >= starts_at)
);

insert into public.event_settings (id) values (1) on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Speakers and agenda
-- ---------------------------------------------------------------------------
create table public.speakers (
  id uuid primary key default gen_random_uuid(),
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  slug text not null unique constraint speakers_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 1 and 120),
  role text not null default '',
  organisation text not null default '',
  bio text not null default '',
  photo jsonb constraint speakers_photo check (private.is_image_asset(photo)),
  linkedin_url text not null default '',
  instagram_url text not null default '',
  website_url text not null default ''
);

create table public.agenda_days (
  id uuid primary key default gen_random_uuid(),
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  day_date date not null unique,
  label text not null default ''
);

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  day_id uuid not null references public.agenda_days (id) on delete cascade,
  start_time time not null,
  end_time time,
  title text not null check (char_length(title) between 1 and 200),
  description text not null default '',
  session_type text not null default 'keynote'
    constraint sessions_type check (session_type in ('keynote', 'panel', 'workshop', 'hackathon', 'networking', 'break')),
  room text not null default '',
  constraint sessions_times check (end_time is null or end_time > start_time)
);

create index sessions_day_start_idx on public.sessions (day_id, start_time);

-- Panels have several speakers, so sessions and speakers are many-to-many.
create table public.session_speakers (
  session_id uuid not null references public.sessions (id) on delete cascade,
  speaker_id uuid not null references public.speakers (id) on delete cascade,
  sort_order integer not null default 0,
  primary key (session_id, speaker_id)
);

create index session_speakers_speaker_idx on public.session_speakers (speaker_id);

-- ---------------------------------------------------------------------------
-- Partners, gallery, FAQ, packages
-- ---------------------------------------------------------------------------
create table public.partners (
  id uuid primary key default gen_random_uuid(),
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  name text not null check (char_length(name) between 1 and 120),
  tier text not null default 'community'
    constraint partners_tier check (tier in ('main', 'gold', 'silver', 'community')),
  website_url text not null default '',
  logo jsonb constraint partners_logo check (private.is_image_asset(logo)),
  description text not null default ''
);

create table public.gallery_photos (
  id uuid primary key default gen_random_uuid(),
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  image jsonb not null constraint gallery_photos_image check (private.is_image_asset(image)),
  caption text not null default ''
);

create table public.faqs (
  id uuid primary key default gen_random_uuid(),
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  category text not null default 'general'
    constraint faqs_category check (category in ('general', 'hackathon', 'partners')),
  question text not null check (char_length(question) between 1 and 300),
  answer text not null
);

create table public.partnership_packages (
  id uuid primary key default gen_random_uuid(),
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  name text not null check (char_length(name) between 1 and 80),
  price_label text not null default '',
  summary text not null default '',
  benefits text[] not null default '{}',
  is_highlighted boolean not null default false
);

-- ---------------------------------------------------------------------------
-- Editable page copy, key figures, testimonials, hackathon details
-- ---------------------------------------------------------------------------

-- One row per text block on the site, e.g. 'home.about', 'speakers.hero', 'hackathon.challenge'.
create table public.page_texts (
  id uuid primary key default gen_random_uuid(),
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  key text not null unique constraint page_texts_key_format check (key ~ '^[a-z_]+\.[a-z_]+$'),
  eyebrow text not null default '',
  title text not null default '',
  body text not null default '',
  image jsonb constraint page_texts_image check (private.is_image_asset(image))
);

create table public.key_figures (
  id uuid primary key default gen_random_uuid(),
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  context text not null default 'home'
    constraint key_figures_context check (context in ('home', 'partners')),
  value text not null check (char_length(value) between 1 and 20),
  label text not null check (char_length(label) between 1 and 80)
);

create table public.testimonials (
  id uuid primary key default gen_random_uuid(),
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  quote text not null check (char_length(quote) between 1 and 600),
  author_name text not null,
  author_role text not null default '',
  organisation text not null default '',
  photo jsonb constraint testimonials_photo check (private.is_image_asset(photo))
);

-- timeline: title = milestone, subtitle = date label
-- prize:    title = place,     subtitle = prize
-- rule:     title = rule,      description = details
-- jury:     title = name,      subtitle = role/organisation, image = photo
create table public.hackathon_items (
  id uuid primary key default gen_random_uuid(),
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  kind text not null constraint hackathon_items_kind check (kind in ('timeline', 'prize', 'rule', 'jury')),
  title text not null check (char_length(title) between 1 and 160),
  subtitle text not null default '',
  description text not null default '',
  image jsonb constraint hackathon_items_image check (private.is_image_asset(image))
);

-- ---------------------------------------------------------------------------
-- RLS for content tables
--   anon + authenticated: read published rows (staff also read drafts)
--   staff (admin/editor): insert, update, delete
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'speakers', 'agenda_days', 'sessions', 'partners', 'gallery_photos', 'faqs',
    'partnership_packages', 'page_texts', 'key_figures', 'testimonials', 'hackathon_items'
  ] loop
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

-- session_speakers only holds ids; anyone may read it (unpublished speakers stay hidden by
-- the speakers policy when joined), staff manage it.
alter table public.session_speakers enable row level security;
revoke insert, update, delete, truncate on public.session_speakers from anon;
revoke truncate on public.session_speakers from authenticated;

create policy "Session speakers are public"
  on public.session_speakers for select to anon, authenticated using (true);
create policy "Staff can insert"
  on public.session_speakers for insert to authenticated with check ((select private.is_staff()));
create policy "Staff can update"
  on public.session_speakers for update to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));
create policy "Staff can delete"
  on public.session_speakers for delete to authenticated using ((select private.is_staff()));

-- Event settings: public read, admin-only update, no insert/delete (singleton).
alter table public.event_settings enable row level security;
revoke insert, update, delete, truncate on public.event_settings from anon;
revoke insert, delete, truncate on public.event_settings from authenticated;

create policy "Settings are public"
  on public.event_settings for select to anon, authenticated using (true);
create policy "Admins update settings"
  on public.event_settings for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create trigger set_updated_at
  before update on public.event_settings
  for each row execute function private.set_updated_at();
