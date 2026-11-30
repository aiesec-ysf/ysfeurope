-- Parallel agenda tracks, co-organisers, and the hackathon's "how it works" steps.

-- ---------------------------------------------------------------------------
-- Tracks. A session without a track is for everyone; sessions in different tracks that
-- start at the same time run in parallel.
-- ---------------------------------------------------------------------------
create table public.tracks (
  id uuid primary key default gen_random_uuid(),
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  name text not null check (char_length(name) between 1 and 60),
  description text not null default '' check (char_length(description) <= 300)
);

-- Deleting a track that still has sessions fails, so sessions never silently become plenary.
alter table public.sessions
  add column track_id uuid references public.tracks (id) on delete restrict;

create index sessions_track_idx on public.sessions (track_id);

-- Same rules as the other content tables.
alter table public.tracks enable row level security;
revoke insert, update, delete, truncate on public.tracks from anon;
revoke truncate on public.tracks from authenticated;

create policy "Published rows are public" on public.tracks for select to anon, authenticated
  using (is_published or (select private.is_staff()));
create policy "Staff can insert" on public.tracks for insert to authenticated
  with check ((select private.is_staff()));
create policy "Staff can update" on public.tracks for update to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));
create policy "Staff can delete" on public.tracks for delete to authenticated
  using ((select private.is_staff()));

create trigger set_updated_at before update on public.tracks
  for each row execute function private.set_updated_at();

create or replace function public.reorder_items(target_table text, ordered_ids uuid[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if target_table not in (
    'speakers', 'agenda_days', 'sessions', 'tracks', 'partners', 'gallery_photos', 'faqs',
    'partnership_packages', 'page_texts', 'key_figures', 'testimonials', 'hackathon_items'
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

-- ---------------------------------------------------------------------------
-- Co-organisers: a list of {"name": "...", "url": "https://..."} instead of one name.
-- ---------------------------------------------------------------------------
create or replace function private.is_organiser_list(list jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case
    when jsonb_typeof(list) is distinct from 'array' or jsonb_array_length(list) > 10 then false
    else not exists (
      select 1
      from jsonb_array_elements(list) as item
      where jsonb_typeof(item) <> 'object'
         or coalesce(jsonb_typeof(item -> 'name'), '') <> 'string'
         or char_length(item ->> 'name') not between 1 and 120
         or coalesce(jsonb_typeof(item -> 'url'), 'string') <> 'string'
         or coalesce(item ->> 'url', '') !~ '^(https://\S+)?$'
    )
  end;
$$;

-- Admins save settings as `authenticated`, so the validators must be callable by that role.
grant execute on function private.is_organiser_list(jsonb) to authenticated;
grant execute on function private.is_image_asset(jsonb) to authenticated;

alter table public.event_settings
  add column organisers jsonb not null default '[]'
    constraint event_settings_organisers check (private.is_organiser_list(organisers));

update public.event_settings
   set organisers = jsonb_build_array(jsonb_build_object('name', organiser_name))
 where organiser_name <> '';

alter table public.event_settings drop column organiser_name;

-- ---------------------------------------------------------------------------
-- Hackathon: "step" items explain how it works (sign up, team matching, build, win).
-- ---------------------------------------------------------------------------
alter table public.hackathon_items drop constraint hackathon_items_kind;
alter table public.hackathon_items add constraint hackathon_items_kind
  check (kind in ('step', 'timeline', 'prize', 'rule', 'jury'));
