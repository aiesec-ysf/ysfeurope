-- The square logo of a speaker's organisation, shown next to its name on speaker cards and
-- in the speaker profile. An image asset like the photo (uploaded in the 64 and 128 px sizes).
alter table public.speakers
  add column organisation_logo jsonb
  constraint speakers_organisation_logo check (private.is_image_asset(organisation_logo));

comment on column public.speakers.organisation_logo is
  'Square logo of the organisation: image asset, sizes 64 and 128 px.';
