-- Admin panel, Phase 1: clean security and performance advisors.

-- registration_state() must tell anonymous visitors whether registration is full without
-- letting them read registrations. The privileged count moves to the private schema (not
-- exposed through the API); the public function is a plain wrapper.
create or replace function private.registration_state()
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

revoke all on function private.registration_state() from public;
grant execute on function private.registration_state() to anon, authenticated;

create or replace function public.registration_state()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select private.registration_state();
$$;

-- Tables only reachable through security-definer functions and the service role: say so
-- explicitly with a deny-all policy (RLS already denied everything without one).
create policy "No direct access" on analytics.salts as restrictive for all
  to anon, authenticated using (false) with check (false);
create policy "No direct access" on analytics.page_views as restrictive for all
  to anon, authenticated using (false) with check (false);
create policy "No direct access" on analytics.daily_stats as restrictive for all
  to anon, authenticated using (false) with check (false);
create policy "No direct access" on analytics.hourly_stats as restrictive for all
  to anon, authenticated using (false) with check (false);
create policy "No direct access" on analytics.consent_log as restrictive for all
  to anon, authenticated using (false) with check (false);
create policy "No direct access" on private.rate_limits as restrictive for all
  to anon, authenticated using (false) with check (false);

create index admin_invites_invited_by_idx on public.admin_invites (invited_by);
