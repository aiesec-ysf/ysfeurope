-- Admin panel, Phase 2B: visitor analytics behind cookie consent.
--
-- * Functions the `track` and `consent` Edge Functions call with the service role: today's
--   salt (the functions make the visitor hash themselves, so the IP address never leaves
--   them), page views, engaged time, goals and consent decisions. Visitors and signed-in users
--   cannot call them.
-- * Goals: a registration or partnership inquiry sent by a visitor who accepted analytics,
--   with the source of the visit, for the conversion funnel. Nothing links a goal to the
--   person who sent the form.
-- * The dashboard's functions (organising team only). They read the rollups, and bring them
--   up to date first when they are more than a minute old.

grant usage on schema private to service_role;

-- When a page view was last active (opened, or its engaged-time beacon), for "live now".
alter table analytics.page_views add column last_seen_at timestamptz not null default now();
create index page_views_last_seen_at_idx on analytics.page_views (last_seen_at);

create table analytics.goals (
  id bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),
  name text not null constraint goals_name check (name in ('registration', 'inquiry')),
  -- Same daily hash and session as the visitor's page views.
  visitor_hash text not null,
  session_id uuid not null,
  referrer_domain text not null default '',
  utm_source text not null default '',
  utm_medium text not null default '',
  utm_campaign text not null default '',
  constraint goals_texts check (
    char_length(referrer_domain) <= 120 and char_length(utm_source) <= 120
    and char_length(utm_medium) <= 120 and char_length(utm_campaign) <= 120)
);
create index goals_occurred_at_idx on analytics.goals (occurred_at);

-- When the rollups were last brought up to date.
create table analytics.rollup_state (
  id smallint primary key default 1 constraint rollup_state_single check (id = 1),
  refreshed_at timestamptz
);
insert into analytics.rollup_state (id) values (1);

alter table analytics.goals enable row level security;
alter table analytics.rollup_state enable row level security;
revoke all on analytics.goals, analytics.rollup_state from public, anon, authenticated;
create policy "No direct access" on analytics.goals as restrictive for all
  to anon, authenticated using (false) with check (false);
create policy "No direct access" on analytics.rollup_state as restrictive for all
  to anon, authenticated using (false) with check (false);

alter table analytics.daily_stats drop constraint daily_stats_dimension;
alter table analytics.daily_stats add constraint daily_stats_dimension check (
  dimension in (
    'total', 'page', 'source', 'campaign', 'country', 'device', 'browser', 'os', 'goal',
    'goal_source'));
comment on column analytics.daily_stats.value is
  'The page, source, country… For goal: registration or inquiry. For goal_source: <goal>:<source>.';

-- ---------------------------------------------------------------------------
-- Collection (service role only)
-- ---------------------------------------------------------------------------
-- Counts one hit for a client and says whether it is still within p_max_hits per window.
create or replace function private.hit_allowed(
  p_bucket text,
  p_client text,
  p_max_hits integer,
  p_window_minutes integer
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_window timestamptz := to_timestamp(
    floor(extract(epoch from now()) / (p_window_minutes * 60)) * p_window_minutes * 60);
  v_hits integer;
begin
  insert into private.rate_limits as r (bucket, client_hash, window_start, hits)
  values (p_bucket, p_client, v_window, 1)
  on conflict (bucket, client_hash, window_start) do update set hits = r.hits + 1
  returning r.hits into v_hits;
  return v_hits <= p_max_hits;
end;
$$;

-- Today's salt (UTC day), for the hashes the Edge Functions make.
create or replace function private.track_salt()
returns jsonb
language sql
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'day', (now() at time zone 'utc')::date,
    'salt', encode(private.daily_salt(), 'hex'));
$$;

-- One page view, engaged-time update or goal, checked by the `track` Edge Function.
create or replace function private.track_event(payload jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_visitor text := payload ->> 'visitor_hash';
begin
  if v_visitor is null or v_visitor !~ '^[0-9a-f]{64}$' then
    return;
  end if;
  -- Per visitor (address and browser): past 300 events in 10 minutes, the rest is dropped.
  if not private.hit_allowed('track', v_visitor, 300, 10) then
    return;
  end if;

  begin
    case payload ->> 'kind'
      when 'view' then
        insert into analytics.page_views (
          view_id, visitor_hash, session_id, path, title, referrer_domain, utm_source,
          utm_medium, utm_campaign, country, device, browser, os, screen, is_entry)
        values (
          (payload ->> 'view_id')::uuid, v_visitor, (payload ->> 'session_id')::uuid,
          payload ->> 'path', coalesce(payload ->> 'title', ''),
          coalesce(payload ->> 'referrer_domain', ''), coalesce(payload ->> 'utm_source', ''),
          coalesce(payload ->> 'utm_medium', ''), coalesce(payload ->> 'utm_campaign', ''),
          coalesce(payload ->> 'country', ''), coalesce(payload ->> 'device', ''),
          coalesce(payload ->> 'browser', ''), coalesce(payload ->> 'os', ''),
          coalesce(payload ->> 'screen', ''), coalesce((payload ->> 'is_entry')::boolean, false))
        on conflict (view_id) do nothing;
      when 'engagement' then
        update analytics.page_views v
           set engaged_seconds = greatest(
                 v.engaged_seconds, least((payload ->> 'seconds')::integer, 3600)),
               last_seen_at = now()
         where v.view_id = (payload ->> 'view_id')::uuid
           and v.session_id = (payload ->> 'session_id')::uuid
           and v.occurred_at > now() - interval '1 day';
      when 'goal' then
        insert into analytics.goals (
          name, visitor_hash, session_id, referrer_domain, utm_source, utm_medium, utm_campaign)
        values (
          payload ->> 'name', v_visitor, (payload ->> 'session_id')::uuid,
          coalesce(payload ->> 'referrer_domain', ''), coalesce(payload ->> 'utm_source', ''),
          coalesce(payload ->> 'utm_medium', ''), coalesce(payload ->> 'utm_campaign', ''));
      else
        null;
    end case;
  exception
    -- A malformed or forged event: drop it.
    when data_exception or integrity_constraint_violation then
      null;
  end;
end;
$$;

-- One cookie-banner decision, checked by the `consent` Edge Function. No address is stored:
-- client_hash only counts decisions per network for the rate limit.
create or replace function private.track_consent(payload jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_client text := payload ->> 'client_hash';
begin
  if v_client is null or v_client !~ '^[0-9a-f]{64}$' then
    return;
  end if;
  -- Per network: past 300 decisions in 10 minutes, the rest is dropped.
  if not private.hit_allowed('consent', v_client, 300, 10) then
    return;
  end if;

  begin
    insert into analytics.consent_log (consent_id, action, analytics, external_media, policy_version)
    values (
      (payload ->> 'consent_id')::uuid, payload ->> 'action', (payload ->> 'analytics')::boolean,
      (payload ->> 'external_media')::boolean, (payload ->> 'policy_version')::integer);
  exception
    when data_exception or integrity_constraint_violation then
      null;
  end;
end;
$$;

create or replace function public.track_salt()
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select private.track_salt();
$$;

create or replace function public.track_event(payload jsonb)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.track_event(payload);
$$;

create or replace function public.track_consent(payload jsonb)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.track_consent(payload);
$$;

-- ---------------------------------------------------------------------------
-- Rollups
-- ---------------------------------------------------------------------------
-- Recomputes the rollups of the given days (event time zone) from the raw page views and goals.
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
  -- One refresh at a time: the scheduled job and the dashboard can both start one.
  perform pg_advisory_xact_lock(hashtext('ysf-analytics-rollup'));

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

  -- Goals, in total and per source of the visit.
  insert into analytics.daily_stats (day, dimension, value, views, visitors, sessions)
  select g.day, d.dimension, d.value, count(*), count(distinct g.visitor_hash),
         count(distinct g.session_id)
  from (
    select (x.occurred_at at time zone zone)::date as day, x.name, x.visitor_hash, x.session_id,
      coalesce(nullif(x.utm_source, ''), nullif(x.referrer_domain, ''), '(direct)') as source
    from analytics.goals x
    where x.occurred_at >= from_ts and x.occurred_at < to_ts
  ) g
  cross join lateral (values ('goal', g.name), ('goal_source', g.name || ':' || g.source))
    as d (dimension, value)
  group by g.day, d.dimension, d.value;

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
  update analytics.rollup_state set refreshed_at = now() where id = 1;
end;
$$;

-- Brings today's and yesterday's rollups up to date when they are over a minute old, unless a
-- refresh is already running (the current rollups are used then).
create or replace function analytics.refresh_if_stale()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1 from analytics.rollup_state s
    where s.id = 1 and s.refreshed_at > now() - interval '1 minute'
  ) or not pg_try_advisory_xact_lock(hashtext('ysf-analytics-rollup')) then
    return;
  end if;
  perform analytics.refresh_recent();
end;
$$;

-- Retention: raw page views and goals 90 days, hourly totals 14 days, salts 2 days, consent
-- records 2 years, rate-limit counters 1 day. Daily rollups are kept.
create or replace function analytics.prune()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from analytics.page_views where occurred_at < now() - interval '90 days';
  delete from analytics.goals where occurred_at < now() - interval '90 days';
  delete from analytics.hourly_stats where hour < now() - interval '14 days';
  delete from analytics.salts where day < (now() at time zone 'utc')::date - 1;
  delete from analytics.consent_log where created_at < now() - interval '2 years';
  delete from private.rate_limits where window_start < now() - interval '1 day';
end;
$$;

-- ---------------------------------------------------------------------------
-- Dashboard (organising team only)
-- ---------------------------------------------------------------------------
-- Sums of the overall rollup over a range of days.
create or replace function private.analytics_totals(from_day date, to_day date)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'views', coalesce(sum(d.views), 0),
    'visitors', coalesce(sum(d.visitors), 0),
    'sessions', coalesce(sum(d.sessions), 0),
    'bounces', coalesce(sum(d.bounces), 0),
    'engaged_seconds', coalesce(sum(d.engaged_seconds), 0))
  from analytics.daily_stats d
  where d.dimension = 'total' and d.day between from_day and to_day;
$$;

-- The top values of one dimension (pages, sources…) over a range of days.
create or replace function private.analytics_breakdown(
  p_dimension text,
  from_day date,
  to_day date,
  max_rows integer
)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select coalesce(
    jsonb_agg(to_jsonb(b) order by b.visitors desc, b.views desc, b.value), '[]'::jsonb)
  from (
    select d.value,
      sum(d.views)::bigint as views,
      sum(d.visitors)::bigint as visitors,
      sum(d.sessions)::bigint as sessions,
      sum(d.bounces)::bigint as bounces,
      sum(d.engaged_seconds)::bigint as engaged_seconds
    from analytics.daily_stats d
    where d.dimension = p_dimension and d.day between from_day and to_day
    group by d.value
    order by 3 desc, 2 desc, 1
    limit max_rows
  ) b;
$$;

-- Visitors → form page → form sent, for registration and partnership, and per source.
create or replace function private.analytics_funnel(from_day date, to_day date)
returns jsonb
language sql
stable
set search_path = ''
as $$
  with stats as (
    select d.dimension, d.value,
      sum(d.views)::bigint as views, sum(d.visitors)::bigint as visitors
    from analytics.daily_stats d
    where d.day between from_day and to_day
      and (d.dimension in ('total', 'source', 'goal', 'goal_source')
        or (d.dimension = 'page' and d.value in ('/register', '/partner-with-us')))
    group by d.dimension, d.value
  ),
  goal_sources as (
    select split_part(s.value, ':', 1) as goal,
      substr(s.value, strpos(s.value, ':') + 1) as source,
      s.views as completions
    from stats s
    where s.dimension = 'goal_source'
  ),
  by_source as (
    select s.value as source, s.visitors,
      coalesce(r.completions, 0) as registrations,
      coalesce(i.completions, 0) as inquiries
    from stats s
    left join goal_sources r on r.goal = 'registration' and r.source = s.value
    left join goal_sources i on i.goal = 'inquiry' and i.source = s.value
    where s.dimension = 'source'
    order by 3 desc, 4 desc, 2 desc, 1
    limit 50
  )
  select jsonb_build_object(
    'visitors', coalesce((select s.visitors from stats s where s.dimension = 'total'), 0),
    'registration', jsonb_build_object(
      'page_visitors', coalesce((select s.visitors from stats s
        where s.dimension = 'page' and s.value = '/register'), 0),
      'completions', coalesce((select s.views from stats s
        where s.dimension = 'goal' and s.value = 'registration'), 0)),
    'inquiry', jsonb_build_object(
      'page_visitors', coalesce((select s.visitors from stats s
        where s.dimension = 'page' and s.value = '/partner-with-us'), 0),
      'completions', coalesce((select s.views from stats s
        where s.dimension = 'goal' and s.value = 'inquiry'), 0)),
    'by_source', coalesce((
      select jsonb_agg(to_jsonb(b)
        order by b.registrations desc, b.inquiries desc, b.visitors desc, b.source)
      from by_source b), '[]'::jsonb));
$$;

-- Cookie-banner decisions in a time range. analytics_accepted / browsers is the consent rate
-- (each browser's latest decision in the range).
create or replace function private.analytics_consent(from_ts timestamptz, to_ts timestamptz)
returns jsonb
language sql
stable
set search_path = ''
as $$
  with decisions as (
    select c.consent_id, c.action, c.analytics, c.created_at
    from analytics.consent_log c
    where c.created_at >= from_ts and c.created_at < to_ts
  ),
  latest as (
    select distinct on (d.consent_id) d.analytics
    from decisions d
    order by d.consent_id, d.created_at desc
  )
  select jsonb_build_object(
    'decisions', (select count(*) from decisions),
    'accept_all', (select count(*) from decisions d where d.action = 'accept_all'),
    'reject_all', (select count(*) from decisions d where d.action = 'reject_all'),
    'custom', (select count(*) from decisions d where d.action = 'custom'),
    'withdraw', (select count(*) from decisions d where d.action = 'withdraw'),
    'browsers', (select count(*) from latest),
    'analytics_accepted', (select count(*) from latest l where l.analytics));
$$;

-- Everything the Analytics screen shows for a range of days (event time zone): totals and the
-- previous period of the same length, the chart (hourly up to two days, daily beyond), the
-- breakdowns, the funnel and the consent decisions.
create or replace function private.admin_analytics(from_day date, to_day date)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_zone text := coalesce(
    (select s.timezone from public.event_settings s where s.id = 1), 'Europe/Brussels');
  v_today date := (now() at time zone v_zone)::date;
  v_days integer := to_day - from_day + 1;
  v_from_ts timestamptz := from_day::timestamp at time zone v_zone;
  v_to_ts timestamptz := (to_day + 1)::timestamp at time zone v_zone;
  v_first_day date;
  v_series jsonb;
begin
  if not private.is_staff() then
    raise exception 'Only the organising team can see the analytics.' using errcode = '42501';
  end if;
  if v_days is null or v_days < 1 or v_days > 3660 then
    raise exception 'Choose a start date on or before the end date, at most ten years apart.'
      using errcode = '22023';
  end if;
  if to_day >= v_today - 1 then
    perform analytics.refresh_if_stale();
  end if;

  select min(d.day) into v_first_day from analytics.daily_stats d where d.dimension = 'total';

  if v_days <= 2 then
    select coalesce(jsonb_agg(jsonb_build_object(
        't', h.hour, 'views', coalesce(s.views, 0), 'visitors', coalesce(s.visitors, 0),
        'sessions', coalesce(s.sessions, 0)) order by h.hour), '[]'::jsonb)
      into v_series
      from generate_series(v_from_ts, v_to_ts - interval '1 hour', interval '1 hour') as h (hour)
      left join analytics.hourly_stats s on s.hour = h.hour;
  else
    -- Days before the first recorded visit are left out (e.g. for "All time").
    select coalesce(jsonb_agg(jsonb_build_object(
        't', g.day, 'views', coalesce(s.views, 0), 'visitors', coalesce(s.visitors, 0),
        'sessions', coalesce(s.sessions, 0)) order by g.day), '[]'::jsonb)
      into v_series
      from (
        select x::date as day
        from generate_series(
          greatest(from_day, coalesce(v_first_day, to_day))::timestamp, to_day::timestamp,
          interval '1 day') as x
      ) g
      left join analytics.daily_stats s on s.dimension = 'total' and s.day = g.day;
  end if;

  return jsonb_build_object(
    'range', jsonb_build_object(
      'from', from_day, 'to', to_day, 'days', v_days, 'time_zone', v_zone,
      'granularity', case when v_days <= 2 then 'hour' else 'day' end,
      'previous_from', from_day - v_days, 'previous_to', from_day - 1),
    'first_day', v_first_day,
    'updated_at', (select s.refreshed_at from analytics.rollup_state s where s.id = 1),
    'totals', private.analytics_totals(from_day, to_day),
    'previous', private.analytics_totals(from_day - v_days, from_day - 1),
    'series', v_series,
    'pages', private.analytics_breakdown('page', from_day, to_day, 500),
    'sources', private.analytics_breakdown('source', from_day, to_day, 100),
    'campaigns', private.analytics_breakdown('campaign', from_day, to_day, 100),
    'countries', private.analytics_breakdown('country', from_day, to_day, 250),
    'devices', private.analytics_breakdown('device', from_day, to_day, 10),
    'browsers', private.analytics_breakdown('browser', from_day, to_day, 50),
    'operating_systems', private.analytics_breakdown('os', from_day, to_day, 50),
    'funnel', private.analytics_funnel(from_day, to_day),
    'consent', private.analytics_consent(v_from_ts, v_to_ts));
end;
$$;

-- One page's trend: hourly from the raw page views up to two days, daily from the rollups beyond.
create or replace function private.admin_analytics_page(page_path text, from_day date, to_day date)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_zone text := coalesce(
    (select s.timezone from public.event_settings s where s.id = 1), 'Europe/Brussels');
  v_today date := (now() at time zone v_zone)::date;
  v_days integer := to_day - from_day + 1;
  v_from_ts timestamptz := from_day::timestamp at time zone v_zone;
  v_to_ts timestamptz := (to_day + 1)::timestamp at time zone v_zone;
  v_first_day date;
  v_series jsonb;
begin
  if not private.is_staff() then
    raise exception 'Only the organising team can see the analytics.' using errcode = '42501';
  end if;
  if v_days is null or v_days < 1 or v_days > 3660 then
    raise exception 'Choose a start date on or before the end date, at most ten years apart.'
      using errcode = '22023';
  end if;
  if to_day >= v_today - 1 then
    perform analytics.refresh_if_stale();
  end if;

  if v_days <= 2 then
    select coalesce(jsonb_agg(jsonb_build_object(
        't', h.hour, 'views', coalesce(s.views, 0), 'visitors', coalesce(s.visitors, 0))
        order by h.hour), '[]'::jsonb)
      into v_series
      from generate_series(v_from_ts, v_to_ts - interval '1 hour', interval '1 hour') as h (hour)
      left join (
        select date_trunc('hour', v.occurred_at, 'UTC') as hour, count(*) as views,
               count(distinct v.visitor_hash) as visitors
        from analytics.page_views v
        where v.path = page_path and v.occurred_at >= v_from_ts and v.occurred_at < v_to_ts
        group by 1
      ) s on s.hour = h.hour;
  else
    select min(d.day) into v_first_day
      from analytics.daily_stats d where d.dimension = 'page' and d.value = page_path;
    select coalesce(jsonb_agg(jsonb_build_object(
        't', g.day, 'views', coalesce(s.views, 0), 'visitors', coalesce(s.visitors, 0))
        order by g.day), '[]'::jsonb)
      into v_series
      from (
        select x::date as day
        from generate_series(
          greatest(from_day, coalesce(v_first_day, to_day))::timestamp, to_day::timestamp,
          interval '1 day') as x
      ) g
      left join analytics.daily_stats s
        on s.dimension = 'page' and s.value = page_path and s.day = g.day;
  end if;

  return jsonb_build_object(
    'path', page_path,
    'series', v_series,
    'totals', (
      select jsonb_build_object(
        'views', coalesce(sum(d.views), 0),
        'visitors', coalesce(sum(d.visitors), 0),
        'engaged_seconds', coalesce(sum(d.engaged_seconds), 0))
      from analytics.daily_stats d
      where d.dimension = 'page' and d.value = page_path and d.day between from_day and to_day));
end;
$$;

-- Visitors active in the last five minutes, and the page each one is on.
create or replace function private.admin_analytics_live()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_staff() then
    raise exception 'Only the organising team can see the analytics.' using errcode = '42501';
  end if;
  return (
    with current_views as (
      select distinct on (v.session_id) v.visitor_hash, v.path
      from analytics.page_views v
      where v.last_seen_at > now() - interval '5 minutes'
      order by v.session_id, v.occurred_at desc
    )
    select jsonb_build_object(
      'visitors', (select count(distinct c.visitor_hash) from current_views c),
      'pages', coalesce((
        select jsonb_agg(jsonb_build_object('path', p.path, 'visitors', p.visitors)
          order by p.visitors desc, p.path)
        from (
          select c.path, count(distinct c.visitor_hash) as visitors
          from current_views c
          group by c.path
        ) p), '[]'::jsonb)));
end;
$$;

-- The main Dashboard's headline numbers.
create or replace function private.admin_analytics_headline()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_zone text := coalesce(
    (select s.timezone from public.event_settings s where s.id = 1), 'Europe/Brussels');
  v_today date := (now() at time zone v_zone)::date;
begin
  if not private.is_staff() then
    raise exception 'Only the organising team can see the analytics.' using errcode = '42501';
  end if;
  perform analytics.refresh_if_stale();
  return jsonb_build_object(
    'today', private.analytics_totals(v_today, v_today),
    'last_7_days', private.analytics_totals(v_today - 6, v_today),
    'live', (
      select count(distinct v.visitor_hash) from analytics.page_views v
      where v.last_seen_at > now() - interval '5 minutes'),
    'updated_at', (select s.refreshed_at from analytics.rollup_state s where s.id = 1));
end;
$$;

create or replace function public.admin_analytics(from_day date, to_day date)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select private.admin_analytics(from_day, to_day);
$$;

create or replace function public.admin_analytics_page(page_path text, from_day date, to_day date)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select private.admin_analytics_page(page_path, from_day, to_day);
$$;

create or replace function public.admin_analytics_live()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select private.admin_analytics_live();
$$;

create or replace function public.admin_analytics_headline()
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select private.admin_analytics_headline();
$$;

-- ---------------------------------------------------------------------------
-- Who may call what
-- ---------------------------------------------------------------------------
revoke all on function private.hit_allowed(text, text, integer, integer) from public, anon, authenticated;
revoke all on function analytics.refresh_if_stale() from public, anon, authenticated;
revoke all on function private.analytics_totals(date, date) from public, anon, authenticated;
revoke all on function private.analytics_breakdown(text, date, date, integer) from public, anon, authenticated;
revoke all on function private.analytics_funnel(date, date) from public, anon, authenticated;
revoke all on function private.analytics_consent(timestamptz, timestamptz) from public, anon, authenticated;

revoke all on function private.track_salt() from public, anon, authenticated;
revoke all on function private.track_event(jsonb) from public, anon, authenticated;
revoke all on function private.track_consent(jsonb) from public, anon, authenticated;
revoke all on function public.track_salt() from public, anon, authenticated;
revoke all on function public.track_event(jsonb) from public, anon, authenticated;
revoke all on function public.track_consent(jsonb) from public, anon, authenticated;
grant execute on function private.track_salt() to service_role;
grant execute on function private.track_event(jsonb) to service_role;
grant execute on function private.track_consent(jsonb) to service_role;
grant execute on function public.track_salt() to service_role;
grant execute on function public.track_event(jsonb) to service_role;
grant execute on function public.track_consent(jsonb) to service_role;

revoke all on function private.admin_analytics(date, date) from public, anon;
revoke all on function private.admin_analytics_page(text, date, date) from public, anon;
revoke all on function private.admin_analytics_live() from public, anon;
revoke all on function private.admin_analytics_headline() from public, anon;
revoke all on function public.admin_analytics(date, date) from public, anon;
revoke all on function public.admin_analytics_page(text, date, date) from public, anon;
revoke all on function public.admin_analytics_live() from public, anon;
revoke all on function public.admin_analytics_headline() from public, anon;
grant execute on function private.admin_analytics(date, date) to authenticated;
grant execute on function private.admin_analytics_page(text, date, date) to authenticated;
grant execute on function private.admin_analytics_live() to authenticated;
grant execute on function private.admin_analytics_headline() to authenticated;
grant execute on function public.admin_analytics(date, date) to authenticated;
grant execute on function public.admin_analytics_page(text, date, date) to authenticated;
grant execute on function public.admin_analytics_live() to authenticated;
grant execute on function public.admin_analytics_headline() to authenticated;
