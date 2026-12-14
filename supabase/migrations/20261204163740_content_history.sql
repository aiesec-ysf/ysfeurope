-- Admin panel, Phase 1: the history of every content change (the brief's content_history /
-- audit log). Each insert, update and delete on a content table stores the row before and
-- after, who made the change and when. It powers the activity log, per-item version history
-- and one-click revert. Submissions are not logged here: they hold personal data.

create table public.content_history (
  id bigint generated always as identity primary key,
  table_name text not null,
  row_id text not null,
  action text not null constraint content_history_action check (action in ('insert', 'update', 'delete')),
  old_data jsonb,
  new_data jsonb,
  changed_by uuid references auth.users (id) on delete set null,
  changed_at timestamptz not null default now()
);

create index content_history_row_idx on public.content_history (table_name, row_id, changed_at desc);
create index content_history_changed_at_idx on public.content_history (changed_at desc);
create index content_history_changed_by_idx on public.content_history (changed_by);

comment on table public.content_history is
  'Every change to content: the row before (old_data) and after (new_data). Written by triggers only.';

-- Staff read it; nobody writes it through the API (only the trigger below does).
alter table public.content_history enable row level security;
revoke all on public.content_history from anon, authenticated;
grant select on public.content_history to authenticated;
create policy "Staff read the content history" on public.content_history
  for select to authenticated using ((select private.is_staff()));

create or replace function private.log_content_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  old_row jsonb := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end;
  new_row jsonb := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end;
  row_key text;
begin
  -- An update that changes nothing but updated_at is not worth a history entry.
  if tg_op = 'UPDATE' and (old_row - 'updated_at') = (new_row - 'updated_at') then
    return null;
  end if;

  row_key := coalesce(new_row, old_row) ->> 'id';
  if row_key is null then
    -- session_speakers has no id of its own.
    row_key := (coalesce(new_row, old_row) ->> 'session_id') || '/'
      || (coalesce(new_row, old_row) ->> 'speaker_id');
  end if;

  insert into public.content_history (table_name, row_id, action, old_data, new_data, changed_by)
  values (tg_table_name, row_key, lower(tg_op), old_row, new_row, (select auth.uid()));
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
    execute format(
      'create trigger y_log_content_change after insert or update or delete on public.%I
         for each row execute function private.log_content_change()', t);
  end loop;
end;
$$;

-- Undo one change: an insert is deleted, a delete is put back, an update gets its previous
-- values back. Runs with the caller's rights, so only staff can revert anything, and the
-- revert itself is logged like any other change.
create or replace function public.revert_content_change(change_id bigint)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  change public.content_history;
  target regclass;
  key_columns text[];
  matches text;
  assignments text;
  affected integer;
begin
  if not (select private.is_staff()) then
    raise exception 'Only the admin team can revert changes.' using errcode = '42501';
  end if;

  select * into change from public.content_history where id = change_id;
  if not found then
    raise exception 'Change % does not exist.', change_id using errcode = 'P0002';
  end if;

  if change.table_name not in (
    'event_settings', 'page_texts', 'site_strings', 'nav_links', 'cookie_items', 'speakers',
    'tracks', 'agenda_days', 'sessions', 'session_speakers', 'partners', 'partnership_packages',
    'gallery_photos', 'faqs', 'key_figures', 'testimonials', 'hackathon_items'
  ) then
    raise exception 'Changes to % cannot be reverted.', change.table_name using errcode = '22023';
  end if;

  target := format('public.%I', change.table_name)::regclass;
  key_columns := case
    when change.table_name = 'session_speakers' then array['session_id', 'speaker_id']
    else array['id']
  end;
  select string_agg(format('t.%1$I = r.%1$I', k), ' and ') into matches from unnest(key_columns) as k;

  if change.action = 'insert' then
    execute format(
      'delete from %s as t using jsonb_populate_record(null::%s, $1) as r where %s',
      target, target, matches
    ) using change.new_data;
  elsif change.action = 'delete' then
    execute format('insert into %s select * from jsonb_populate_record(null::%s, $1)', target, target)
      using change.old_data;
  else
    select string_agg(format('%1$I = r.%1$I', a.attname), ', ' order by a.attnum)
      into assignments
      from pg_attribute a
     where a.attrelid = target and a.attnum > 0 and not a.attisdropped
       and a.attname <> all (key_columns || array['created_at', 'updated_at']);
    execute format(
      'update %s as t set %s from jsonb_populate_record(null::%s, $1) as r where %s',
      target, assignments, target, matches
    ) using change.old_data;
  end if;

  get diagnostics affected = row_count;
  if affected = 0 then
    raise exception 'Nothing to revert: the item has changed or no longer exists.'
      using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.revert_content_change(bigint) from public, anon;
grant execute on function public.revert_content_change(bigint) to authenticated;

-- New entries appear live in the admin's activity feed (staff only, through RLS).
alter publication supabase_realtime add table public.content_history;
