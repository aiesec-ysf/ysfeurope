-- Storage buckets for uploaded images. All four are public: anyone can download a file by
-- its URL. The policies below only decide who may list, upload, replace and delete files.
--
-- The `site` bucket holds the hero image (site/hero/…), which only admins may change, and
-- page images (site/pages/…), which editors may change too.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('speakers', 'speakers', true, 5242880, array['image/webp', 'image/jpeg', 'image/png']),
  ('partners', 'partners', true, 5242880, array['image/webp', 'image/jpeg', 'image/png']),
  ('gallery', 'gallery', true, 5242880, array['image/webp', 'image/jpeg', 'image/png']),
  ('site', 'site', true, 5242880, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create or replace function private.can_manage_object(bucket text, object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    bucket in ('speakers', 'partners', 'gallery', 'site')
    and (select private.is_staff())
    and (bucket <> 'site' or object_name like 'pages/%' or (select private.is_admin()));
$$;

revoke all on function private.can_manage_object(text, text) from public;
grant execute on function private.can_manage_object(text, text) to authenticated;

-- Staff need SELECT on their objects for upserts (replacing a file) and deletes.
-- No SELECT policy exists for anon, so public buckets cannot be listed anonymously.
create policy "ysf: staff can see managed images"
  on storage.objects for select to authenticated
  using (private.can_manage_object(bucket_id, name));

create policy "ysf: staff can upload images"
  on storage.objects for insert to authenticated
  with check (private.can_manage_object(bucket_id, name));

create policy "ysf: staff can replace images"
  on storage.objects for update to authenticated
  using (private.can_manage_object(bucket_id, name))
  with check (private.can_manage_object(bucket_id, name));

create policy "ysf: staff can delete images"
  on storage.objects for delete to authenticated
  using (private.can_manage_object(bucket_id, name));
