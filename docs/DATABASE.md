# Database

Supabase (Postgres 17, Auth, Storage, Realtime, pg_cron), region eu-west-1, Free plan. The
project URL and the anon (publishable) key live only in `.env.local` and in the GitHub secrets,
never in the repository. The site and the scripts never use a secret key. Only the two Edge
Functions (`track` and `consent`, see below) call the database with the project's secret key,
which Supabase gives them at run time; it is in neither the repository nor the site.

## Access rules (Row Level Security)

RLS is on for every table, and the security advisor reports nothing.

- **Roles:** `profiles.role` is `admin`, `editor` or empty, checked through `auth.uid()` by
  `private.is_staff()` (admin or editor) and `private.is_admin()`. At least one admin always
  remains (trigger `keep_one_admin`).
- **Invitation only:** an account can only be created for an address in `admin_invites`, and it
  gets that invitation's role at once. Any other sign-up is refused by the database
  (`private.handle_new_user`), so the open sign-up endpoint cannot be abused. Admins manage the
  invitations.
- **Content tables:** anyone reads published rows (`is_published = true`); staff also read
  drafts and can insert, update and delete. `site_strings` has no drafts: everyone reads it.
  `session_speakers` only shows links between a published session and a published speaker.
- **`event_settings`:** one row (`id = 1`); everyone reads it, only admins change it. Never put
  anything secret in it.
- **Submissions** (`registrations`, `partner_inquiries`):
  - Anonymous visitors can only insert the form's columns, and never read anything back.
  - Staff read them and change the status, notes and personal details (correction on request).
    Admins delete them.
  - Registrations are accepted only while `registration_open` is true.
  - Triggers, in order:
    1. rate limit per network (registrations 30 an hour, inquiries 10);
    2. drop honeypot submissions;
    3. lowercase the email, and set `created_at` on the server;
    4. silently skip a duplicate email;
    5. set the status, consent time and policy version on the server;
    6. check the age on the first day (`min_age` to `max_age`) and the capacity (waitlist, or
       refuse).

  `hackathon_applications` is unused and closed to submissions.

- **History:** `content_history` is readable by staff only and written only by triggers.
- **Analytics:** the `analytics` schema is not exposed through the API at all. Its tables, and
  `private.rate_limits`, deny every direct access; only security-definer functions and the
  service role use them. Recording events (`track_event`, `track_consent`) and reading the
  day's salt (`track_salt`) are allowed to the service role only, that is to the Edge Functions;
  the dashboard's functions (`admin_analytics…`) answer the organising team only.
- **Storage:** buckets `speakers`, `partners`, `gallery` and `site` are public to read (5 MB,
  WebP/JPEG/PNG); only staff can upload, replace or delete files.

`npm run test:rls` checks all of this with the anon key (59 checks).

## Tables

Content tables share `id`, `sort_order`, `is_published`, `created_at` and `updated_at` (kept up to
date by a trigger). Every change to them is logged in `content_history`, and bumps
`content_version`.

| Table                    | What it holds                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `event_settings`         | Site settings: event and site name, hero eyebrow/text/image, start and end (the countdown target), time zone, city, venue, map link, `registration_open`, `registration_note` (scrolls above the hero card), closed messages, `capacity` (empty = no limit), `waitlist_enabled`, `min_age` and `max_age`, `organisers` (list of `{name, url}`), contact email, social links, privacy policy link, default SEO description and OG image, announcement banner (text, link, on/off), cookie consent policy version and re-prompt months |
| `page_texts`             | One block of page copy per `key` (`page.block`): eyebrow, title, body, image and `data` (extra typed fields). `seo.<page>` blocks hold each page's search title (title), description (body) and link-preview image. The blocks are listed in `src/features/pageTexts/keys.ts`                                                                                                                                                                                                                                                        |
| `site_strings`           | Interface copy by key (`cta.register.label`, `agenda.no_match`…) and `locale` (`en`). The site has a default for every key in `src/content/strings.ts`; a row replaces it. `{name}`-style placeholders are filled in by the site                                                                                                                                                                                                                                                                                                     |
| `nav_links`              | Menus: `menu` (`main` = header and the footer's Explore column, `footer` = Take part), label, link                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `cookie_items`           | What the site stores in the browser, for the cookie banner and policy: category (necessary, analytics, external), name, provider, storage, purpose, duration                                                                                                                                                                                                                                                                                                                                                                         |
| `speakers`               | `slug` (URL key), name, `role` (job title), organisation, `organisation_logo` (square logo), bio, photo, LinkedIn/Instagram/website links                                                                                                                                                                                                                                                                                                                                                                                            |
| `tracks`                 | Parallel tracks: name, description. A track that still has sessions can't be deleted                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `agenda_days`            | `day_date` (unique), label                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `sessions`               | Day, `track_id` (empty = for everyone), start and end time, title, description, `session_type` (keynote, panel, workshop, hackathon, networking, break), room                                                                                                                                                                                                                                                                                                                                                                        |
| `session_speakers`       | Which speakers are in which session, in order                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `partners`               | `slug` (URL key), name, `tier` (main, gold, silver, community), website and LinkedIn links, logo, description (the first paragraph is the short version on cards)                                                                                                                                                                                                                                                                                                                                                                    |
| `gallery_photos`         | Image, caption                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `faqs`                   | `category` (general, hackathon, partners), question, answer                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `partnership_packages`   | Name, price label, summary, benefits (list), `is_highlighted`                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `key_figures`            | `context` (home, partners), value (e.g. `200+`), label                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `testimonials`           | Quote, author name and role, organisation, photo                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `hackathon_items`        | `kind` (step, timeline, prize, rule, jury), title, subtitle, description, image                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `content_version`        | One row: `version` goes up with every content change (and when registration fills up or reopens). Open pages watch it through Realtime and fetch fresh content                                                                                                                                                                                                                                                                                                                                                                       |
| `content_history`        | Every content change: table, row, action, the row before and after, who and when. Powers the activity log, version history and revert                                                                                                                                                                                                                                                                                                                                                                                                |
| `profiles`               | One per login: email, full name, role                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `admin_invites`          | Email addresses allowed to create an account, with their role, who invited them and when they accepted                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `registrations`          | Full name, email, university or organisation, city, country (ISO code), `occupation` (student, young_professional, job_seeker, other), date of birth, `participation` (alone, group, team) and team name (required for a group or team), dietary and accessibility needs, how they heard of the forum, referrer and UTM columns (left empty, see Analytics), consent with its time and policy version, `status` (pending, accepted, waitlisted, rejected, checked_in), admin notes                                                   |
| `partner_inquiries`      | Company, contact name, email, phone, package of interest, message, consent with its time and policy version, referrer and UTM columns (left empty), `status` (new, contacted, negotiating, confirmed, declined), `read_at` (empty = unread), admin notes                                                                                                                                                                                                                                                                             |
| `hackathon_applications` | The old separate hackathon form: empty, kept, closed to submissions                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

Group and team members each register separately with the same team name, so everyone gives
their own consent (decided 2026-12-04).

Content that exists but is not shown at the moment: the hackathon timeline, rules and jury items
and their page texts, `hackathon.eligibility` and `hackathon.faq` (the Hackathon page shows the
concept, steps, prizes and main partners), and `partners.why_join`.

## Analytics (schema `analytics`)

First-party, filled by the `track` and `consent` Edge Functions (below). Page views are only
recorded for visitors who accept analytics in the cookie banner; visitors who refuse are not
counted at all (no anonymous counting, decided 2026-12-04).

| Table          | What it holds                                                                                                                                                                                                                                                                                                                  | Kept    |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------- |
| `page_views`   | One row per page view: time, path, title, referrer domain, UTM source/medium/campaign, country, device, browser, OS, screen size bucket, entry page flag, engaged seconds, last activity (for "live now"), session id (random per visit), visitor hash (HMAC of IP and user agent with the day's salt; the IP is never stored) | 90 days |
| `goals`        | A form sent by a visitor who accepted analytics: `registration` or `inquiry`, the visit's source, its session id and visitor hash. Nothing links it to the person who sent the form, so the funnel needs no personal data (the referrer and UTM columns of `registrations` and `partner_inquiries` stay empty)                 | 90 days |
| `daily_stats`  | Rollups per day (event time zone), dimension (total, page, source, campaign, country, device, browser, OS, goal, goal_source) and value: views, unique visitors, sessions, bounces, engaged seconds, anonymous views (always 0). For `goal`, views count the forms sent; `goal_source` values read `<goal>:<source>`           | Forever |
| `hourly_stats` | Totals per hour, for the Today and Yesterday charts                                                                                                                                                                                                                                                                            | 14 days |
| `salts`        | One random salt per day; without it, hashes of different days cannot be linked                                                                                                                                                                                                                                                 | 2 days  |
| `consent_log`  | Cookie banner decisions: random anonymous id (the same for all of one browser's decisions), action (accept_all, reject_all, custom, withdraw), categories, policy version. No IP, no personal data                                                                                                                             | 2 years |
| `rollup_state` | When the rollups were last brought up to date                                                                                                                                                                                                                                                                                  | —       |

Visitors are unique per day (the hash changes daily), so a longer period adds up daily uniques.
The country comes from the browser's time zone (Edge Functions get no IP geolocation, and a
geolocation service would receive the address). Device comes from the browser (touch screen and
size), browser and OS from the user agent.

Scheduled jobs (pg_cron): `ysf-analytics-rollup` recomputes today and yesterday every 10 minutes;
`ysf-analytics-prune` applies the retention above every night at 03:17 UTC. The dashboard's
functions also bring today and yesterday up to date first when the rollups are more than a minute
old, so its numbers are current without scanning the raw page views.

## Edge Functions

In `supabase/functions/`, deployed without JWT verification (the site sends beacons without a
key; each event is checked and rate-limited in the database). The site calls them with
`?forceFunctionRegion=eu-west-1`, so they run in Ireland next to the database, whatever the
visitor's location. They answer 204 at once and finish in the background.

- **`track`**: page views, engaged time and goals from the site's tracker. It drops crawlers,
  link previews, monitors and scripted browsers, requests with Do Not Track or Global Privacy
  Control, `/admin` paths and malformed payloads; hashes the visitor (IP address and user agent
  with the day's salt, in memory only); and calls `track_event`. Rate limit: 300 events per
  visitor per 10 minutes.
- **`consent`**: cookie banner decisions, through `track_consent`. The address is only hashed to
  limit decisions per network (300 per 10 minutes); it is not stored.
- Shared code: `_shared/collect.ts` (beacon handling, hashing, database calls) and
  `_shared/timezones.ts` (country per time zone, generated by `npm run analytics:timezones`).

To deploy after a change: `supabase functions deploy track --no-verify-jwt` and the same for
`consent` (or the Supabase MCP `deploy_edge_function` with `verify_jwt: false`).

Supabase's own request logs (kept a few days by the platform, like any host's) record the IP
address of every API and function request; the privacy policy draft says so.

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

Callable through the API:

- `site_content()`: all published content in one JSON document (settings, registration state,
  strings, page texts, menus, speakers, tracks, agenda with speaker ids, partners, packages,
  gallery, FAQs, figures, testimonials, hackathon items, cookie list). About 13 ms in the
  database, 13 KB gzipped. Drafts are never included, even for a signed-in admin.
- `registration_state()`: `{open, full, waitlist}` for the public form.
- `reorder_items(target_table, ordered_ids)`: saves a new order (staff).
- `revert_content_change(change_id)`: undoes one logged change (staff).
- `admin_person_data(email)`, `admin_delete_person(email)`: GDPR export (staff) and deletion
  (admins) of everything stored about one address.
- Analytics dashboard (staff), all from the rollups, days in the event's time zone:
  - `admin_analytics(from_day, to_day)`: everything the Analytics screen shows: totals and the
    previous period of the same length, the chart (hourly up to two days, daily beyond), pages,
    sources, campaigns, countries, devices, browsers, operating systems, the funnel (visitors →
    form page → form sent, for registration and partnership, and per source) and the cookie
    decisions (the consent rate is `analytics_accepted / browsers`).
  - `admin_analytics_page(page_path, from_day, to_day)`: one page's trend.
  - `admin_analytics_live()`: visitors active in the last five minutes and their pages.
  - `admin_analytics_headline()`: today, last 7 days and live now, for the main Dashboard.
- `admin_registration_stats()` (staff): registrations in total, today, in the last 7 days, places
  taken against the capacity, per status and day, and the ten most common countries, occupations,
  ways of joining, ways of hearing of the forum and organisations.
- `admin_team()` (staff): the team's names and roles, to say who changed what.
- For the Edge Functions only (service role): `track_salt()`, `track_event(payload)`,
  `track_consent(payload)`.

Internal (`private` and `analytics`, not exposed):

- Checks: `is_image_asset`, `is_organiser_list`, `is_web_url`, `is_link`, `texts_within`.
- Access: `is_staff`, `is_admin`, `can_manage_object`, `registration_state`.
- Triggers: `set_updated_at`, `log_content_change`, `bump_content_version`,
  `sync_registration_full`, `handle_new_user`, `stamp_invite`, `screen_submission`,
  `skip_duplicate_email`, `rate_limit_submission`, `prepare_registration`,
  `prepare_partner_inquiry`, `track_submission_update`.
- Hashing and limits: `daily_salt`, `request_client_hash` (the caller's address from the API
  request headers, hashed), `enforce_rate_limit`, `hit_allowed`.
- Analytics: `refresh_rollups(from, to)`, `refresh_recent()`, `refresh_if_stale()`, `prune()`,
  and the dashboard's parts `analytics_totals`, `analytics_breakdown`, `analytics_funnel`,
  `analytics_consent`.

## Migrations

Files in `supabase/migrations/` are named after the version recorded in the project, so the
Supabase CLI sees them as applied. All of them are additive: no table, column or row was dropped.

| Migration                                  | Change                                                                                                                                                        |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `20261126143954_roles_and_profiles`        | Roles, profiles, admin helpers                                                                                                                                |
| `20261126144029_content`                   | All content tables and their policies                                                                                                                         |
| `20261126144049_submissions`               | The three form tables, checks and triggers                                                                                                                    |
| `20261126144058_storage`                   | Buckets and storage policies                                                                                                                                  |
| `20261126144102_functions`                 | `reorder_items`                                                                                                                                               |
| `20261130134230_tracks_and_organisers`     | `tracks`, `sessions.track_id`, `event_settings.organisers`, hackathon `step` items                                                                            |
| `20261130142618_registration_note`         | `event_settings.registration_note`                                                                                                                            |
| `20261202120832_speaker_organisation_logo` | `speakers.organisation_logo`                                                                                                                                  |
| `20261202130822_partner_slug_and_linkedin` | `partners.slug` (unique, filled from the names) and `partners.linkedin_url`                                                                                   |
| `20261204163639_admin_content_model`       | Settings for the admin, `page_texts.data`, `site_strings`, `nav_links`, `cookie_items`, `content_version`, length and link checks, tighter `session_speakers` |
| `20261204163740_content_history`           | `content_history`, its triggers and `revert_content_change`                                                                                                   |
| `20261204163933_analytics_and_rate_limits` | The `analytics` schema, salts, rate limits, rollups and the two scheduled jobs                                                                                |
| `20261204164150_submissions_for_admin`     | Final registration fields, statuses, notes, consent time, capacity and waitlist, rate limits, GDPR functions, hackathon form closed                           |
| `20261204164325_admin_invites`             | Invitation-only accounts                                                                                                                                      |
| `20261204164428_site_content_function`     | `site_content()`                                                                                                                                              |
| `20261204164952_admin_advisor_fixes`       | `registration_state` split, explicit deny policies, an index                                                                                                  |
| `20261204173555_site_content_text_dates`   | `site_content()` also returns each page text's last change date (the privacy policy's "Last updated")                                                         |
| `20261204181352_analytics_tracking`        | What the Edge Functions record (page views, engaged time, goals, consent), `goals`, live activity, the dashboard's functions and on-demand rollups            |
| `20261206194609_admin_dashboard`           | `admin_registration_stats()` and `admin_team()` for the admin's Dashboard and activity feed                                                                   |

To change the schema: apply the migration to the project (Supabase MCP `apply_migration` or the
CLI), save the same SQL as `supabase/migrations/<version>_<name>.sql`, update
`src/lib/database.types.ts` (generated types) and `src/lib/types.ts`, then run
`npm run test:rls`.

## Content that used to be hardcoded

`npm run seed:content` writes `supabase/seed-content.sql` from `src/content/strings.ts` and
`src/content/seo.ts`: the 192 interface strings (buttons, labels, both forms, the cookie banner
and policy), the 10 pages' search titles and descriptions, the two menus, the cookie list and
the default search description. Running the file only adds what is missing and never
overwrites an edit made in the admin. It has been run on the project.

The privacy and cookie policies are page texts (`privacy.page`, `cookies.page`) in
`supabase/seed.sql`: drafts to review, with the data controller's details still in brackets.

## Placeholder content

- `supabase/seed.sql` fills the event settings and all content tables. It does nothing if
  speakers already exist. It matches what is in the project now.
- `npm run seed:images` uploads the placeholder images: Unsplash photos and generated logos for
  the fictional companies. Existing files are skipped. Run it signed in as an admin
  (`npm run seed:images -- --admin <email>`, asks for the password). Uploading with the anon key
  needs a temporary insert policy on `storage.objects` limited to the `seed/` paths, which must
  be dropped straight after the run.
