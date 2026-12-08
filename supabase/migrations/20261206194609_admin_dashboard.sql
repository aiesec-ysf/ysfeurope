-- Admin panel, Phase 3: the Dashboard's registration statistics (counted in the database, so
-- thousands of rows never travel to the browser) and the team list the activity feed uses to
-- name who changed what. Both answer the organising team only.

-- Registration counts: totals, today and the last 7 days (event time zone), places taken against
-- the capacity, per status and day, and the most common answers of the useful form fields.
create or replace function private.admin_registration_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_zone text := coalesce(
    (select s.timezone from public.event_settings s where s.id = 1), 'Europe/Brussels');
  v_today date := (now() at time zone v_zone)::date;
begin
  if not private.is_staff() then
    raise exception 'Only the organising team can see registrations.' using errcode = '42501';
  end if;

  return (
    with r as (
      select (x.created_at at time zone v_zone)::date as day, x.status, x.country, x.occupation,
             x.participation, nullif(btrim(x.heard_from), '') as heard_from,
             nullif(btrim(x.organisation), '') as organisation
      from public.registrations x
    ),
    top as (
      select d.field, d.value, count(*) as n
      from r
      cross join lateral (values
        ('countries', r.country), ('occupations', r.occupation),
        ('participation', r.participation), ('heard_from', r.heard_from),
        ('organisations', r.organisation)
      ) as d (field, value)
      where d.value is not null
      group by d.field, d.value
    ),
    ranked as (
      select t.field, t.value, t.n,
             row_number() over (partition by t.field order by t.n desc, t.value) as rank
      from top t
    )
    select jsonb_build_object(
      'total', (select count(*) from r),
      'today', (select count(*) from r where r.day = v_today),
      'last_7_days', (select count(*) from r where r.day > v_today - 7),
      'places_taken', (select count(*) from r where r.status in ('pending', 'accepted', 'checked_in')),
      'capacity', (select s.capacity from public.event_settings s where s.id = 1),
      'today_date', v_today,
      'by_status', coalesce((
        select jsonb_object_agg(x.status, x.n)
        from (select r.status, count(*) as n from r group by r.status) x), '{}'::jsonb),
      'per_day', coalesce((
        select jsonb_agg(jsonb_build_object('day', x.day, 'count', x.n) order by x.day)
        from (select r.day, count(*) as n from r group by r.day) x), '[]'::jsonb),
      'breakdowns', coalesce((
        select jsonb_object_agg(f.field, f.items)
        from (
          select k.field, jsonb_agg(jsonb_build_object('value', k.value, 'count', k.n)
                   order by k.n desc, k.value) as items
          from ranked k
          where k.rank <= 10
          group by k.field
        ) f), '{}'::jsonb)
    )
  );
end;
$$;

-- The organising team: id, name to show (full name or email) and role. For labels in the
-- activity feed and history, which editors see too (profiles themselves are admin-only).
create or replace function private.admin_team()
returns table (id uuid, name text, email text, role public.app_role)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_staff() then
    raise exception 'Only the organising team can see the team.' using errcode = '42501';
  end if;
  return query
    select p.id, coalesce(nullif(btrim(p.full_name), ''), p.email), p.email, p.role
    from public.profiles p
    where p.role is not null
    order by 2;
end;
$$;

create or replace function public.admin_registration_stats()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select private.admin_registration_stats();
$$;

create or replace function public.admin_team()
returns table (id uuid, name text, email text, role public.app_role)
language sql
stable
security invoker
set search_path = ''
as $$
  select * from private.admin_team();
$$;

revoke all on function private.admin_registration_stats() from public, anon;
revoke all on function private.admin_team() from public, anon;
revoke all on function public.admin_registration_stats() from public, anon;
revoke all on function public.admin_team() from public, anon;
grant execute on function private.admin_registration_stats() to authenticated;
grant execute on function private.admin_team() to authenticated;
grant execute on function public.admin_registration_stats() to authenticated;
grant execute on function public.admin_team() to authenticated;
