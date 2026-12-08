-- Admin panel, Phase 1: first-party analytics storage, cookie-consent records and the helpers
-- that rate-limit form submissions. Nothing here is reachable through the Data API: the
-- analytics schema is not exposed, and visitor data only arrives through the tracking Edge
-- Function (Phase 2B), which uses the service role.

create extension if not exists pg_cron with schema pg_catalog;

create schema if not exists analytics;
revoke all on schema analytics from public, anon, authenticated;
comment on schema analytics is
  'First-party visitor analytics and cookie-consent records. Not exposed through the Data API.';

-- One random salt per day (UTC). Visitor and rate-limit hashes are made with it, so they cannot
-- be linked from one day to the next. Salts are deleted after two days.
create table analytics.salts (
  day date primary key,
  salt bytea not null default extensions.gen_random_bytes(32),
  created_at timestamptz not null default now()
);

-- Raw page views, kept 90 days.
create table analytics.page_views (
  id bigint generated always as identity primary key,
  -- Chosen by the browser, so the closing "engaged time" beacon can find its page view.
  view_id uuid not null unique,
  occurred_at timestamptz not null default now(),
  -- false = an anonymous count for a visitor who refused analytics: no hash, no session.
  consented boolean not null default true,
  -- HMAC of IP address + user agent with the day's salt. The address itself is never stored.
  visitor_hash text,
  -- Random id per browser tab (sessionStorage), only after consent.
  session_id uuid,
  path text not null,
  title text not null default '',
  referrer_domain text not null default '',
  utm_source text not null default '',
  utm_medium text not null default '',
  utm_campaign text not null default '',
  country text not null default '',
  device text not null default '',
  browser text not null default '',
  os text not null default '',
  screen text not null default '',
  is_entry boolean not null default false,
  engaged_seconds integer not null default 0,
  constraint page_views_path check (char_length(path) between 1 and 300 and path like '/%'),
  constraint page_views_texts check (
    char_length(title) <= 200 and char_length(referrer_domain) <= 120
    and char_length(utm_source) <= 120 and char_length(utm_medium) <= 120
    and char_length(utm_campaign) <= 120 and char_length(browser) <= 40
    and char_length(os) <= 40),
  constraint page_views_country check (country = '' or country ~ '^[A-Z]{2}$'),
  constraint page_views_device check (device in ('', 'mobile', 'tablet', 'desktop')),
  constraint page_views_screen check (screen in ('', 'xs', 'sm', 'md', 'lg', 'xl')),
  constraint page_views_engaged check (engaged_seconds between 0 and 86400),
  constraint page_views_identity check (
    (consented and visitor_hash is not null)
    or (not consented and visitor_hash is null and session_id is null))
);

create index page_views_occurred_at_idx on analytics.page_views (occurred_at);
create index page_views_session_idx on analytics.page_views (session_id, occurred_at)
  where session_id is not null;

-- Daily rollups in the event's time zone, kept forever: one row per day, dimension and value.
-- Visitors are unique per day (the hash changes daily), so a longer range adds daily uniques.
create table analytics.daily_stats (
  day date not null,
  dimension text not null,
  value text not null,
  views integer not null default 0,
  visitors integer not null default 0,
  sessions integer not null default 0,
  bounces integer not null default 0,
  engaged_seconds bigint not null default 0,
  anonymous_views integer not null default 0,
  primary key (day, dimension, value),
  constraint daily_stats_dimension check (
    dimension in ('total', 'page', 'source', 'campaign', 'country', 'device', 'browser', 'os'))
);

-- Hourly totals for the Today and Yesterday charts, kept 14 days.
create table analytics.hourly_stats (
  hour timestamptz primary key,
  views integer not null default 0,
  visitors integer not null default 0,
  sessions integer not null default 0,
  anonymous_views integer not null default 0
);

-- Cookie-banner decisions: a random anonymous id, the choice and the policy version.
-- No IP address, no personal data.
create table analytics.consent_log (
  id bigint generated always as identity primary key,
  consent_id uuid not null,
  action text not null
    constraint consent_log_action check (action in ('accept_all', 'reject_all', 'custom', 'withdraw')),
  analytics boolean not null,
  external_media boolean not null,
  policy_version integer not null constraint consent_log_version check (policy_version >= 1),
  created_at timestamptz not null default now()
);

create index consent_log_created_at_idx on analytics.consent_log (created_at);

-- Form rate limits: hits per hashed client address and time window.
create table private.rate_limits (
  bucket text not null,
  client_hash text not null,
  window_start timestamptz not null,
  hits integer not null default 0,
  primary key (bucket, client_hash, window_start)
);

-- RLS on, no policies: only the functions below (owned by postgres) and the service role
-- read or write these tables.
alter table analytics.salts enable row level security;
alter table analytics.page_views enable row level security;
alter table analytics.daily_stats enable row level security;
alter table analytics.hourly_stats enable row level security;
alter table analytics.consent_log enable row level security;
alter table private.rate_limits enable row level security;
revoke all on all tables in schema analytics from public, anon, authenticated;
revoke all on private.rate_limits from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Hashing and rate limiting
-- ---------------------------------------------------------------------------
-- Today's salt, created on first use.
create or replace function private.daily_salt()
returns bytea
language plpgsql
security definer
set search_path = ''
as $$
declare
  today date := (now() at time zone 'utc')::date;
  result bytea;
begin
  select s.salt into result from analytics.salts s where s.day = today;
  if result is null then
    insert into analytics.salts (day) values (today) on conflict (day) do nothing;
    select s.salt into result from analytics.salts s where s.day = today;
  end if;
  return result;
end;
$$;

-- The calling visitor's address, hashed with today's salt and never stored in clear. Null when
-- the request did not come through the API (SQL editor, scheduled jobs).
create or replace function private.request_client_hash()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  headers jsonb := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb;
  address text := btrim(coalesce(
    headers ->> 'cf-connecting-ip',
    split_part(coalesce(headers ->> 'x-forwarded-for', ''), ',', 1)
  ));
begin
  if address = '' then
    return null;
  end if;
  return encode(extensions.hmac(convert_to(address, 'UTF8'), private.daily_salt(), 'sha256'), 'hex');
end;
$$;

-- Counts one hit for the calling client and raises "rate_limited" past p_max_hits per window.
create or replace function private.enforce_rate_limit(
  p_bucket text,
  p_max_hits integer,
  p_window_minutes integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_client text := private.request_client_hash();
  v_window timestamptz;
  v_hits integer;
begin
  if v_client is null then
    return;
  end if;
  v_window := to_timestamp(
    floor(extract(epoch from now()) / (p_window_minutes * 60)) * p_window_minutes * 60
  );
  insert into private.rate_limits as r (bucket, client_hash, window_start, hits)
  values (p_bucket, v_client, v_window, 1)
  on conflict (bucket, client_hash, window_start) do update set hits = r.hits + 1
  returning r.hits into v_hits;
  if v_hits > p_max_hits then
    raise exception 'rate_limited'
      using errcode = 'P0001',
            hint = 'Too many submissions from this network. Please try again later.';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Rollups and clean-up
-- ---------------------------------------------------------------------------
-- Recomputes the rollups of the given days (event time zone) from the raw page views.
create or replace function analytics.refresh_rollups(from_day date, to_day date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  zone text := coalesce(
    (select s.timezone from public.event_settings s where s.id = 1), 'Europe/Brussels');
  from_ts timestamptz := from_day::timestamp at time zone zone;
  to_ts timestamptz := (to_day + 1)::timestamp at time zone zone;
begin
  delete from analytics.daily_stats where day between from_day and to_day;
  delete from analytics.hourly_stats where hour >= from_ts and hour < to_ts;

  with pv as (
    select
      (v.occurred_at at time zone zone)::date as day,
      v.occurred_at, v.consented, v.visitor_hash, v.session_id, v.path, v.engaged_seconds,
      coalesce(nullif(v.utm_source, ''), nullif(v.referrer_domain, ''), '(direct)') as source,
      nullif(v.utm_campaign, '') as campaign,
      coalesce(nullif(v.country, ''), '(unknown)') as country,
      coalesce(nullif(v.device, ''), '(unknown)') as device,
      coalesce(nullif(v.browser, ''), '(unknown)') as browser,
      coalesce(nullif(v.os, ''), '(unknown)') as os
    from analytics.page_views v
    where v.occurred_at >= from_ts and v.occurred_at < to_ts
  ),
  -- A session is described by its first page view (landing page, source, country…).
  sess as (
    select distinct on (pv.day, pv.session_id)
      pv.day, pv.session_id, pv.path as landing_page, pv.source, pv.campaign, pv.country,
      pv.device, pv.browser, pv.os,
      count(*) over (partition by pv.day, pv.session_id) as page_count
    from pv
    where pv.session_id is not null
    order by pv.day, pv.session_id, pv.occurred_at
  ),
  view_stats as (
    select pv.day, d.dimension, d.value,
      count(*) as views,
      count(distinct pv.visitor_hash) as visitors,
      coalesce(sum(pv.engaged_seconds), 0) as engaged_seconds,
      count(*) filter (where not pv.consented) as anonymous_views
    from pv
    cross join lateral (values
      ('total', ''), ('page', pv.path), ('source', pv.source), ('campaign', pv.campaign),
      ('country', pv.country), ('device', pv.device), ('browser', pv.browser), ('os', pv.os)
    ) as d (dimension, value)
    where d.value is not null
    group by pv.day, d.dimension, d.value
  ),
  session_stats as (
    select sess.day, d.dimension, d.value,
      count(*) as sessions,
      count(*) filter (where sess.page_count = 1) as bounces
    from sess
    cross join lateral (values
      ('total', ''), ('page', sess.landing_page), ('source', sess.source),
      ('campaign', sess.campaign), ('country', sess.country), ('device', sess.device),
      ('browser', sess.browser), ('os', sess.os)
    ) as d (dimension, value)
    where d.value is not null
    group by sess.day, d.dimension, d.value
  )
  insert into analytics.daily_stats
    (day, dimension, value, views, visitors, sessions, bounces, engaged_seconds, anonymous_views)
  select v.day, v.dimension, v.value, v.views, v.visitors,
         coalesce(s.sessions, 0), coalesce(s.bounces, 0), v.engaged_seconds, v.anonymous_views
  from view_stats v
  left join session_stats s using (day, dimension, value);

  insert into analytics.hourly_stats (hour, views, visitors, sessions, anonymous_views)
  select date_trunc('hour', v.occurred_at, 'UTC'), count(*), count(distinct v.visitor_hash),
         count(distinct v.session_id), count(*) filter (where not v.consented)
  from analytics.page_views v
  where v.occurred_at >= from_ts and v.occurred_at < to_ts
  group by 1;
end;
$$;

-- Today and yesterday, so late beacons (engaged time) are counted.
create or replace function analytics.refresh_recent()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  zone text := coalesce(
    (select s.timezone from public.event_settings s where s.id = 1), 'Europe/Brussels');
  today date := (now() at time zone zone)::date;
begin
  perform analytics.refresh_rollups(today - 1, today);
end;
$$;

-- Retention: raw page views 90 days, hourly totals 14 days, salts 2 days, consent records
-- 2 years, rate-limit counters 1 day. Daily rollups are kept.
create or replace function analytics.prune()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from analytics.page_views where occurred_at < now() - interval '90 days';
  delete from analytics.hourly_stats where hour < now() - interval '14 days';
  delete from analytics.salts where day < (now() at time zone 'utc')::date - 1;
  delete from analytics.consent_log where created_at < now() - interval '2 years';
  delete from private.rate_limits where window_start < now() - interval '1 day';
end;
$$;

revoke all on function private.daily_salt() from public, anon, authenticated;
revoke all on function private.request_client_hash() from public, anon, authenticated;
revoke all on function private.enforce_rate_limit(text, integer, integer) from public, anon, authenticated;
revoke all on function analytics.refresh_rollups(date, date) from public, anon, authenticated;
revoke all on function analytics.refresh_recent() from public, anon, authenticated;
revoke all on function analytics.prune() from public, anon, authenticated;

-- Rollups every 10 minutes; clean-up every night at 03:17 (UTC).
select cron.schedule('ysf-analytics-rollup', '*/10 * * * *', 'select analytics.refresh_recent()');
select cron.schedule('ysf-analytics-prune', '17 3 * * *', 'select analytics.prune()');
