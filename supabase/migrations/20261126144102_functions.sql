-- Drag-and-drop reordering: writes sort_order for a whole list in one transaction.
-- SECURITY INVOKER, so the caller's RLS policies apply (only staff can update content).

create or replace function public.reorder_items(target_table text, ordered_ids uuid[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if target_table not in (
    'speakers', 'agenda_days', 'sessions', 'partners', 'gallery_photos', 'faqs',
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

revoke all on function public.reorder_items(text, uuid[]) from public, anon;
grant execute on function public.reorder_items(text, uuid[]) to authenticated;
