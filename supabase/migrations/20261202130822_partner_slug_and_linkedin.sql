-- Partners get a URL key, like speakers (/partners?partner=<slug>), and a LinkedIn page
-- (feedback 2026-12-02: each partner shows a LinkedIn and a website icon).
alter table public.partners
  add column slug text,
  add column linkedin_url text not null default '';

update public.partners
set slug = trim(both '-' from regexp_replace(lower(name), '[^a-z0-9]+', '-', 'g'));

alter table public.partners
  alter column slug set not null,
  add constraint partners_slug_key unique (slug),
  add constraint partners_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$');

comment on column public.partners.slug is 'URL key: /partners?partner=<slug>.';
comment on column public.partners.linkedin_url is 'The partner''s LinkedIn page; empty = no link.';
