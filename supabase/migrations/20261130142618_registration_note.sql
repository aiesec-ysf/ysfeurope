-- A short line shown under the main Register button,
-- e.g. "Free to participate · Registration mandatory · Limited places".
alter table public.event_settings
  add column registration_note text not null default ''
    constraint event_settings_registration_note check (char_length(registration_note) <= 160);
