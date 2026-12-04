# Database

Supabase (Postgres, Auth, Storage), region eu-west-1, Free plan. The project URL and the anon
(publishable) key live only in `.env.local` and in the GitHub secrets, never in the repository.
The service-role key is never used by the site or the scripts.

## Access rules (Row Level Security)

RLS is on for every table.

- **Roles:** `profiles.role` is `admin`, `editor` or empty. A new login has no role until an
  admin gives it one. Helpers: `private.is_staff()` (admin or editor) and `private.is_admin()`.
  At least one admin always remains (trigger `keep_one_admin`).
- **Content tables:** anyone reads published rows (`is_published = true`); staff also read drafts
  and can insert, update and delete.
- **`event_settings`:** one row (`id = 1`); everyone reads it, only admins change it.
- **Submissions** (`registrations`, `hackathon_applications`, `partner_inquiries`): anonymous
  visitors can only insert (column-level grants) and never read anything back. Staff read them;
  admins delete them. Registrations are accepted only while `registration_open` is true
  (hackathon applications: `hackathon_open`). Triggers drop honeypot submissions, lowercase the
  email, set `created_at` on the server and silently skip a duplicate email.
- **Storage:** buckets `speakers`, `partners`, `gallery` and `site` are public to read (5 MB,
  WebP/JPEG/PNG); only staff can upload, replace or delete files.

`npm run test:rls` checks all of this with the anon key (25 checks).

## Tables

Content tables share `id`, `sort_order`, `is_published`, `created_at` and `updated_at` (kept up to
date by a trigger).

| Table                    | What it holds                                                                                                                                                                                                                                                                                        |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `event_settings`         | Event name, hero eyebrow/text/image, start and end, time zone, city, venue, map link, `registration_open`, `registration_note` (`A · B · C`, scrolls above the hero card), closed messages, `hackathon_open`, `organisers` (list of `{name, url}`), contact email, social links, privacy policy link |
| `speakers`               | `slug` (URL key), name, `role` (job title), organisation, `organisation_logo` (square logo), bio, photo, LinkedIn/Instagram/website links                                                                                                                                                            |
| `tracks`                 | Parallel tracks: name, description. A track that still has sessions can't be deleted                                                                                                                                                                                                                 |
| `agenda_days`            | `day_date` (unique), label                                                                                                                                                                                                                                                                           |
| `sessions`               | Day, `track_id` (empty = for everyone), start and end time, title, description, `session_type` (keynote, panel, workshop, hackathon, networking, break), room                                                                                                                                        |
| `session_speakers`       | Which speakers are in which session, in order                                                                                                                                                                                                                                                        |
| `partners`               | `slug` (URL key), name, `tier` (main, gold, silver, community), website and LinkedIn links, logo, description (the first paragraph is the short version on cards)                                                                                                                                    |
| `gallery_photos`         | Image, caption                                                                                                                                                                                                                                                                                       |
| `faqs`                   | `category` (general, hackathon, partners), question, answer                                                                                                                                                                                                                                          |
| `partnership_packages`   | Name, price label, summary, benefits (list), `is_highlighted`                                                                                                                                                                                                                                        |
| `page_texts`             | One block of page copy per `key` (`page.block`): eyebrow, title, body, image. Every key is listed in `src/features/pageTexts/keys.ts`                                                                                                                                                                |
| `key_figures`            | `context` (home, partners), value (e.g. `200+`), label                                                                                                                                                                                                                                               |
| `testimonials`           | Quote, author name and role, organisation, photo                                                                                                                                                                                                                                                     |
| `hackathon_items`        | `kind` (step, timeline, prize, rule, jury), title, subtitle, description, image                                                                                                                                                                                                                      |
| `profiles`               | One per login: email, full name, role                                                                                                                                                                                                                                                                |
| `registrations`          | Full name, email, organisation, city, consent (Phase 4 adds alone / group / team of five and a team name)                                                                                                                                                                                            |
| `hackathon_applications` | Old separate hackathon form; to be removed in Phase 4 (registration includes the hackathon)                                                                                                                                                                                                          |
| `partner_inquiries`      | Company, contact name, email, phone, package of interest, message                                                                                                                                                                                                                                    |

Content that exists but is not shown at the moment: the hackathon timeline, rules and jury items
and their page texts, `hackathon.eligibility` and `hackathon.faq` (the Hackathon page shows the
concept, steps, prizes and main partners).

## Text typed in the admin

Plain text, never HTML: `**words**` are highlighted (white bold text on solid brand purple), a
blank line starts a new paragraph and lines starting with `- ` become a bullet list
(`src/components/RichText.tsx`).

## Images

An image is a JSON object `{bucket, path, widths, width, height, alt}`; each size is stored as
`<bucket>/<path>-<width>.webp`. Sizes per kind (`IMAGE_PRESETS` in `src/lib/images.ts`):

| Kind                                              | Widths         |
| ------------------------------------------------- | -------------- |
| Photo                                             | 480, 960, 1600 |
| Portrait                                          | 480, 960       |
| Logo (wide)                                       | 300, 600       |
| Mark (square logo, e.g. a speaker's organisation) | 64, 128        |

The hero image lives at fixed paths (`site/hero/landscape-{960,1600}`,
`site/hero/portrait-{600,900}`) so the page can preload it before any data arrives; the
settings only hold its alt text and focal point.

## Functions

- `public.reorder_items(target_table, ordered_ids)`: saves a new order; runs with the caller's
  rights and only for a fixed list of tables.
- `private.is_image_asset`, `private.is_organiser_list`: shape checks used by constraints.
- `private.set_updated_at`, `private.can_manage_object`, `private.is_staff`, `private.is_admin`.

## Migrations

Files in `supabase/migrations/` are named after the version recorded in the project, so the
Supabase CLI sees them as applied.

| Migration                                  | Change                                                                             |
| ------------------------------------------ | ---------------------------------------------------------------------------------- |
| `20261126143954_roles_and_profiles`        | Roles, profiles, admin helpers                                                     |
| `20261126144029_content`                   | All content tables and their policies                                              |
| `20261126144049_submissions`               | The three form tables, checks and triggers                                         |
| `20261126144058_storage`                   | Buckets and storage policies                                                       |
| `20261126144102_functions`                 | `reorder_items`                                                                    |
| `20261130134230_tracks_and_organisers`     | `tracks`, `sessions.track_id`, `event_settings.organisers`, hackathon `step` items |
| `20261130142618_registration_note`         | `event_settings.registration_note`                                                 |
| `20261202120832_speaker_organisation_logo` | `speakers.organisation_logo`                                                       |
| `20261202130822_partner_slug_and_linkedin` | `partners.slug` (unique, filled from the names) and `partners.linkedin_url`        |

To change the schema: apply the migration to the project (Supabase MCP `apply_migration` or the
CLI), save the same SQL as `supabase/migrations/<version>_<name>.sql`, update
`src/lib/database.types.ts` (generated types) and `src/lib/types.ts`, then run
`npm run test:rls`.

## Placeholder content

- `supabase/seed.sql` fills the event settings and all content tables. It does nothing if
  speakers already exist. It matches what is in the project now.
- `npm run seed:images` uploads the placeholder images: Unsplash photos and generated logos for
  the fictional companies. Existing files are skipped. Run it signed in as an admin
  (`npm run seed:images -- --admin <email>`, asks for the password). Uploading with the anon key
  needs a temporary insert policy on `storage.objects` limited to the `seed/` paths, which must
  be dropped straight after the run.
