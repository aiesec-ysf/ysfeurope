# Admin panel: Phase 0 audit

Audit of the website and its Supabase project on 2026-12-04 (commit `af53651`), before any
admin code is written. It answers the brief's Phase 0 and its cookie addendum: what exists, what
is hardcoded, what is missing or unsafe, and the content model the admin panel will edit.

**Status:** the audit describes the state before the work. Phase 1 (data model and security) was
done on 2026-12-04, on the `admin-panel` branch. It closes security gaps 1 to 6 and 10, and
decisions 1 and 2 were taken as proposed (each team member registers separately). See
[DATABASE.md](DATABASE.md) for the result. Phase 2A (public site integration) followed the same day and fixed
the missing link-preview image (bug 9); see [ARCHITECTURE.md](ARCHITECTURE.md). Phase 2B
(analytics and cookie consent) and Phase 3 (the admin panel, parts 3A to 3D) are done too; decision 3 was taken as "no": visitors who refuse
analytics are not counted at all.

## 1. Summary

- **Most content is already in the database.** 13 content tables, 38 page-text blocks and a
  settings row hold every speaker, session, partner, FAQ, figure, prize, image and page text.
  Row Level Security is on for all 18 tables.
- **Still hardcoded:** the interface copy (about 90 strings: navigation, button labels and
  links, empty states, labels, footer headings, 404 page), the SEO titles and descriptions,
  index.html defaults, page-header fallback titles, the logo and favicons.
- **No forms are live.** `/register` and `/partner-with-us` are placeholders. Their tables exist
  and are protected, and they hold **0 rows**, so there is nothing to migrate.
- **No admin can log in yet.** The project has 0 users, the admin route is a placeholder, and
  there are no Edge Functions, no Realtime tables and no scheduled jobs.
- **Security is sound but has gaps** (section 2.9). Submissions have no rate limiting and no
  update policy. An unused intake table still accepts inserts. There is no privacy policy.
  One advisor warning remains, and public sign-ups probably need closing.
- **The site has no cookies and no third-party scripts today.** Fonts are self-hosted, and
  maps and social media are plain links. Only analytics will need consent.
- **Little is tied to GitHub Pages.** The base path is already an environment variable. Only
  the Pages workflow, its `404.html` copy and the site URL it computes are Pages-specific.
- **One bug found:** every page advertises `/brand/og-image.jpg` as its link-preview image, and
  that file does not exist.

## 2. Supabase today

### 2.1 Project

Postgres 17, region eu-west-1, Free plan, healthy.

- **Installed extensions:** pgcrypto, uuid-ossp, pg_stat_statements, supabase_vault.
- **Available but off:** pg_cron and pg_net, which are needed for analytics rollups and
  pruning.

### 2.2 Tables (all with RLS on)

| Table                    | Rows | Anyone (anon) can                                        | Staff can                                   |
| ------------------------ | ---: | -------------------------------------------------------- | ------------------------------------------- |
| `event_settings`         |    1 | read everything                                          | read; **admins** update                     |
| `page_texts`             |   38 | read published                                           | read all, insert, update, delete            |
| `speakers`               |    8 | read published                                           | same                                        |
| `tracks`                 |    3 | read published                                           | same                                        |
| `agenda_days`            |    2 | read published                                           | same                                        |
| `sessions`               |   28 | read published                                           | same                                        |
| `session_speakers`       |   18 | read **all rows**                                        | same                                        |
| `partners`               |   12 | read published                                           | same                                        |
| `partnership_packages`   |    3 | read published                                           | same                                        |
| `gallery_photos`         |    9 | read published                                           | same                                        |
| `faqs`                   |   11 | read published                                           | same                                        |
| `key_figures`            |    8 | read published                                           | same                                        |
| `testimonials`           |    3 | read published                                           | same                                        |
| `hackathon_items`        |   19 | read published                                           | same                                        |
| `registrations`          |    0 | insert listed columns while `registration_open`; no read | read; **admins** delete; **nobody** updates |
| `partner_inquiries`      |    0 | insert listed columns, always; no read                   | read; **admins** delete; **nobody** updates |
| `hackathon_applications` |    0 | insert while `hackathon_open` (still true); no read      | read; admins delete                         |
| `profiles`               |    0 | nothing                                                  | own row; admins read all and set roles      |

"Staff" means `profiles.role` is `admin` or `editor`, checked through `auth.uid()` by
`private.is_staff()` and `private.is_admin()`. A new login gets no role. A trigger keeps at least
one admin.

### 2.3 Functions and triggers

- **`private` schema:**
  - `is_staff`, `is_admin`: role checks.
  - `can_manage_object`: storage writes.
  - `is_image_asset`, `is_organiser_list`: shape checks.
  - `set_updated_at`: on every content table except `session_speakers`, and on profiles.
  - `handle_new_user`, `sync_user_email`: on auth.users.
  - `keep_one_admin`: on profiles.
- **Submission triggers:**
  - `screen_submission`: silently drops honeypot hits, lowercases the email and sets
    `created_at` on the server.
  - `skip_duplicate_email`: silently skips a second registration with the same email.
- **`public` schema:**
  - `reorder_items(table, ids)`: runs with the caller's rights.
  - `rls_auto_enable()`: the event trigger that turns RLS on for new tables.

### 2.4 Storage

Four public buckets: `speakers`, `partners`, `gallery` and `site`. Each has a 5 MB limit and
accepts WebP, JPEG and PNG.

- **Contents:** 93 files, about 3.3 MB, all generated sizes of the placeholder images.
- **Read:** files are public by URL. Listing them is not possible without a staff role.
- **Write:** upload, replace and delete are for staff only.

### 2.5 Auth

- 0 users.
- Roles live in `profiles.role`.
- Email login works with supabase-js. Magic links need the site URL in Auth → URL
  Configuration.
- I cannot read the Auth settings through the API. Public sign-up is on by default, so anyone
  can probably create an account today. Such an account gets no role and sees nothing, but it
  should still be closed.

### 2.6 Realtime and Edge Functions

The `supabase_realtime` publication exists but contains no tables, and there are no Edge
Functions.

### 2.7 What the site reads and writes

Reads go through ten per-table queries (`src/features/*/use*.ts`). Home makes about 8 requests;
the Agenda page makes 2. The site writes nothing yet, because no forms are live.

### 2.8 Advisors

- **Security:** one warning, about `rls_auto_enable()` (gap 3 below).
- **Performance:** four "unused index" notes, which is expected while tables are empty.

### 2.9 Security gaps and issues

| #   | Issue                                                                                                                                                                            | Risk   | Fix (phase)                                                                                                   |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------- |
| 1   | No rate limiting on submissions (only the honeypot and duplicate-email skip)                                                                                                     | Medium | Submissions through an Edge Function or a database function with per-hash limits, optional Turnstile (2A)     |
| 2   | Public sign-up probably open                                                                                                                                                     | Low    | Admin invitations by email allowlist; reject other sign-ups (1, SETUP.md)                                     |
| 3   | `rls_auto_enable()` (security definer) is executable by anon and signed-in users. Postgres refuses direct calls to event-trigger functions, so it is harmless, but it is flagged | Low    | Revoke EXECUTE (1)                                                                                            |
| 4   | `hackathon_applications` is unused but still accepts anonymous inserts                                                                                                           | Low    | Close its insert policy; keep the empty table, since the brief forbids drops (1)                              |
| 5   | `session_speakers` is readable in full, including links to unpublished sessions or speakers (IDs only)                                                                           | Low    | Only rows whose session and speaker are published (1)                                                         |
| 6   | Submissions have no update policy and no status or notes columns                                                                                                                 | n/a    | Add the columns and admin-only update policies (1)                                                            |
| 7   | No privacy policy (`privacy_policy_url` is empty); consent checkboxes have nothing to link to                                                                                    | Legal  | Privacy Policy and Cookie Policy pages, editable in the admin (2A); the data controller is needed (section 9) |
| 8   | Free plan: no automatic backups, a limited number of Realtime connections, and the project pauses after a week without activity                                                  | Ops    | Decide the plan before registrations open (section 9); weekly export as a fallback                            |
| 9   | Link previews point to a missing `/brand/og-image.jpg`                                                                                                                           | Bug    | Default OG image in settings, plus a file in the build (2A)                                                   |
| 10  | `event_settings` is entirely public. Fine today, but nothing secret may ever be added to it (analytics salts, internal notes)                                                    | Note   | Keep secrets in a non-exposed schema (1)                                                                      |

The anon key is the only key in the frontend. The service-role key is not used anywhere in the
repository and will only exist as an Edge Function secret.

## 3. Pages and sections

| Route              | Status      | Sections (data source)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------------ | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Layout             | Built       | Header: logo (file), navigation (code), Partner with us and Register buttons (code). Phone menu. Footer: logo, hero text and organisers (settings), Explore links and Take part links (code), contact email and social links (settings), copyright (code)                                                                                                                                                                                                                                                                                                                     |
| `/`                | Built       | **Hero:** eyebrow, event name, hero text with highlight, dates, city (settings); ticker (`registration_note`); Register button (code); countdown to `starts_at`; hero image at a fixed Storage path. **Then:** partner logo strip (`home.partners`, partners); About (`home.about`); Themes (`home.themes` and the two theme blocks); Key figures (`home.figures`, key_figures); Hackathon teaser (`home.hackathon`, prizes); Speakers preview (`home.speakers`, first 4 speakers); Gallery with lightbox; FAQ; closing banner (`home.cta`); Event structured data (settings) |
| `/speakers`        | Built       | Header (`speakers.hero`); all speakers; profile modal (bio, links, sessions) at `?speaker=`; closing banner                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `/agenda`          | Built       | Header; day tabs (agenda_days); track and type filters (tracks, code labels); timeline (sessions, session_speakers); closing banner                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `/hackathon`       | Built       | Header; concept; steps; gold prizes (hackathon_items); main partners with profile modal; closing banner                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `/partners`        | Built       | Header; partners by tier; profile modal at `?partner=`; closing banner                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `/partner-with-us` | Placeholder | Header and closing banner. To build: value, audience figures, packages, testimonials, inquiry form (their texts and data already exist)                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `/register`        | Placeholder | Header. To build: the form and its success message                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `/hackathon/apply` | Redirect    | To `/register`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Anything else      | Built       | 404 page (code)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `/admin/*`         | Placeholder | Separate lazy chunk, `noindex`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |

**In the database but not shown:**

- Hackathon timeline, rules and jury, and the hackathon eligibility and FAQ texts.
- `partners.why_join`.
- Everything for Partner with us: texts, the three packages, the three testimonials and the
  audience figures.
- `register.success`.

**Not on the site, though the brief mentions them:** a team section (no data exists), an
announcement banner, a capacity or waitlist setting, a cookie banner, and Privacy and Cookie
Policy pages.

## 4. Content inventory

### 4.1 Hardcoded today (becomes editable)

| What                  | Where                                           | Items                                                                                                                                                                                                                                            |
| --------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Navigation            | `src/content/ui.ts` `NAV_LINKS`                 | 5 labels and their order (the routes themselves stay fixed)                                                                                                                                                                                      |
| Calls to action       | `src/content/ui.ts` `CTA`                       | 7 button labels and their targets (Register now, Partner with us, Register to hear them live, Save your spot, Become a partner, Join the hackathon, Send partnership inquiry)                                                                    |
| Interface copy        | `src/content/ui.ts` `UI`                        | About 70 strings: menu, skip link, error and retry text, countdown labels, "Meet all speakers", profile labels, partner tier names, session type names, agenda filter labels, empty states, gallery labels, footer headings, copyright, 404 page |
| SEO                   | `src/content/seo.ts`, `index.html`              | Site name; title and description for 8 pages; the default title and description in index.html; `og:site_name`                                                                                                                                    |
| Link-preview image    | `src/components/Seo.tsx`                        | `/brand/og-image.jpg`, missing                                                                                                                                                                                                                   |
| Page-header fallbacks | `PageHero fallbackTitle` on 6 pages             | Shown only when the database text is missing; they become part of the bundled fallback                                                                                                                                                           |
| Placeholder page text | `src/pages/PageScaffold.tsx`                    | Removed when Register and Partner with us are built                                                                                                                                                                                              |
| Hero image            | Storage `site/hero/{landscape,portrait}-*.webp` | Already replaceable at its fixed path; the admin gets an upload for it. Alt text and focus point are in settings                                                                                                                                 |
| Logo and favicons     | `public/brand/*`, `public/favicon.ico`          | See the exceptions below                                                                                                                                                                                                                         |

### 4.2 Already in the database

- **Settings:** the 25 columns of `event_settings`:
  - name, eyebrow, hero text and hero image;
  - start, end and time zone (the countdown target is the start, 23 April 2027 08:30
    Brussels);
  - city, venue, address and map link;
  - registration and hackathon open toggles with their closed messages, and the ticker note;
  - organisers (3), contact email, Instagram, LinkedIn and Facebook links, privacy link
    (empty).
- **Page texts:** 38 blocks, each with eyebrow, title, body (supports `**highlight**`,
  paragraphs and `- ` lists) and an optional image.
- **Collections:** speakers 8, tracks 3, agenda days 2, sessions 28, session speakers 18,
  partners 12, packages 3, gallery 9, FAQs 11, key figures 8, testimonials 3, hackathon items
  19 (steps, prizes, timeline, rules, jury). Each has an order and a published toggle.
- **Images:** a JSON object `{bucket, path, widths, width, height, alt}`, so alt text is
  already required data.

### 4.3 Proposed exceptions (stay in code)

- **Favicons and app icons:** browsers fetch them before any script runs.
- **The logo file:** it is the brand mark and is used before data arrives.
- **Design tokens:** colours, fonts, spacing and the 12 px radius are design, not content.
- **Action icons:** arrows, close, menu and the social glyphs.
- **Route paths:** `/speakers`, `/agenda` and the others stay fixed; their labels are
  editable.
- **Structural layout:** section order on a page. Sections can be hidden and edited, but not
  rearranged.

Say if any of these should be editable after all.

## 5. Forms

| Form            | Page today                                  | Table                    | Fields                                                                      | Protection                                                                                                                                     | Rows |
| --------------- | ------------------------------------------- | ------------------------ | --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ---: |
| Registration    | `/register` placeholder (no form)           | `registrations`          | full name, email, organisation, city, consent, honeypot                     | Column-level insert grant; open only while `registration_open`; length and email checks; unique email (repeat silently skipped); honeypot drop |    0 |
| Partner inquiry | `/partner-with-us` placeholder (no form)    | `partner_inquiries`      | company, contact name, email, phone, package of interest, message, honeypot | Insert grant; checks; honeypot drop                                                                                                            |    0 |
| Hackathon       | `/hackathon/apply` redirects to `/register` | `hackathon_applications` | as registration plus team name and motivation                               | As registration; **still open** (gap 4)                                                                                                        |    0 |

No submissions exist, so nothing needs migrating. The registration fields must match the final
form: the agreed plan adds "alone / group of 2–4 / full team of 5" and a team name, and the brief
adds country, university and status. See decision 1 in section 9.

## 6. Build, routing and hosting

- **Stack:** Vite 8, React 18, TypeScript, Tailwind 4, React Router 7, TanStack Query 5,
  supabase-js 2, Node 26. React Hook Form, Zod and dnd-kit are installed but not used yet (they
  are for the forms and the admin's reordering).
- **Base path:** `BASE_PATH` (env) becomes Vite's `base`, and the router's `basename` follows
  it. Unset means the domain root, which is right for cPanel.
- **GitHub Pages specifics (all in `.github/workflows/pages.yml`):**
  - `BASE_PATH=/ysfeurope/`;
  - `VITE_SITE_URL` is computed from the repository;
  - `dist/index.html` is copied to `404.html`, so deep links work but answer with status 404.

  There is no `gh-pages` script and no redirect hack in the code.

- **For cPanel:**
  - a new workflow, with `BASE_PATH` unset and `VITE_SITE_URL` set to the domain;
  - `.htaccess` in `public/` with HTTPS, SPA fallback, compression, caching and security
    headers;
  - `robots.txt` and `sitemap.xml`;
  - no `404.html` copy.

  The Pages workflow can stay as a manual preview.

- **Bundle today:**
  - 115 KB gzipped of initial JavaScript; every page is a lazy chunk.
  - `/admin` is already its own lazy chunk, so public visitors download none of it. I will
    measure before and after each phase.

## 7. Browser storage and third parties (cookie audit)

| Item                               | Type                             | When                                              | Provider                       | Category                             |
| ---------------------------------- | -------------------------------- | ------------------------------------------------- | ------------------------------ | ------------------------------------ |
| `ysf:reloaded-for-new-version`     | sessionStorage                   | Only if a page chunk fails to load after a deploy | first party                    | Strictly necessary                   |
| `sb-<project>-auth-token`          | localStorage                     | Admin login only; public visitors never get it    | Supabase (first-party backend) | Strictly necessary                   |
| Consent record (planned)           | localStorage                     | After a choice in the banner                      | first party                    | Strictly necessary                   |
| Content cache (planned)            | localStorage                     | First visit                                       | first party                    | Strictly necessary                   |
| "Exclude my visits" flag (planned) | localStorage                     | Admin login only                                  | first party                    | Strictly necessary                   |
| Turnstile (planned, if chosen)     | third-party script on form pages | When a form is shown                              | Cloudflare                     | Strictly necessary (spam protection) |
| Analytics session id (planned)     | sessionStorage                   | Only after analytics consent                      | first party                    | Analytics                            |

- **Cookies:** none, today or planned.
- **Fonts:** Poppins is already self-hosted.
- **Images and data:** loaded from Supabase (API and Storage), the site's own backend. It
  sets no cookies, but it is a data processor to name in the privacy policy.
- **Embeds:** none. The venue map and social profiles are plain links. The "External media"
  category starts empty, and the click-to-load placeholder will be built for when one is
  added.

## 8. Content model (target)

The brief's rule "reuse existing tables, never rename or drop" decides the mapping below. Names
in brackets are the brief's.

### Singletons (one record, edited as a form)

| Content                                                                                                                                                                                                                                                                | Table                                                      |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Site settings: identity, dates and time zone, venue, registration toggle, **capacity and waitlist (new)**, organisers, contact, social links, **default SEO and OG image (new)**, **announcement banner (new)**, **consent policy version and re-prompt months (new)** | `event_settings` (`site_settings`), extended               |
| Page sections, one per section of each page: eyebrow, title, rich text, image, plus a typed `data` field for buttons, links and visibility                                                                                                                             | `page_texts` (`page_sections`), extended with `data` jsonb |
| SEO per page: title, description, OG image, noindex                                                                                                                                                                                                                    | `page_texts` keys `seo.<page>`                             |
| Interface copy: navigation labels and order, button labels and targets, messages, labels, footer, 404, form labels and messages, cookie banner texts. Keyed strings, ready for a second language                                                                       | **new** `site_strings` (one keyed document per language)   |
| Privacy Policy and Cookie Policy pages                                                                                                                                                                                                                                 | `page_texts` keys `privacy.page`, `cookies.page`           |

### Collections (reorder, show or hide, duplicate, delete)

| Collection                                     | Table                                                    |
| ---------------------------------------------- | -------------------------------------------------------- |
| Speakers                                       | `speakers`                                               |
| Tracks                                         | `tracks`                                                 |
| Agenda days                                    | `agenda_days`                                            |
| Sessions, with their speakers                  | `sessions` and `session_speakers` (`agenda_items`)       |
| Partners (with tier)                           | `partners`                                               |
| Partnership packages                           | `partnership_packages`                                   |
| Gallery photos                                 | `gallery_photos`                                         |
| FAQs (by category)                             | `faqs`                                                   |
| Key figures (Home and Partner with us)         | `key_figures` (`stats`)                                  |
| Testimonials                                   | `testimonials`                                           |
| Hackathon steps, prizes, timeline, rules, jury | `hackathon_items`                                        |
| Organisers                                     | list inside `event_settings`                             |
| Cookie list per category                       | **new** `cookie_items`                                   |
| Team                                           | not on the site; I will not create it unless you want it |

`is_published` plays the role of the brief's `is_visible`. Every collection table already has
`sort_order`, `created_at` and `updated_at`, except the session–speaker links (order only).

### Submissions

| Submission                 | Table                                                                                                                                                                                                                  |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Registrations              | `registrations`, extended: the final form fields, `status` (pending, accepted, waitlisted, rejected, checked in), `admin_notes`, `consent_timestamp` (`consent` stays as `consent_given`), source and UTM of the visit |
| Partnership inquiries      | `partner_inquiries` (`partnership_inquiries`), extended: `status` (new, contacted, negotiating, confirmed, declined), `read_at`, `admin_notes`, `consent`, `consent_timestamp`                                         |
| Old hackathon applications | `hackathon_applications`: kept, empty, intake closed                                                                                                                                                                   |

### System (new)

- **History:** `content_history`, the previous and new value of every content change, who
  made it and when. It is filled by one generic trigger and powers diffs, revert and the
  activity log.
- **Admin access:** `profiles.role` stays the allowlist checked through `auth.uid()`. A new
  `admin_invites` (email and role) lets you invite people from Settings, and only invited
  emails can create an account.
- **Analytics:** a schema the API does not expose, holding:
  - raw page views, kept 90 days;
  - daily rollups (day × page × source × country × device), kept forever;
  - daily salts, deleted after two days;
  - rate-limit counters.

  The dashboard reads them only through admin-checked functions.

- **Consent:** `consent_log`, to which anonymous visitors may only insert.

## 9. Decisions I need from you

1. **Registration form fields.** My proposal:
   - full name, email, country of residence, city;
   - university or organisation, and status (student or young professional);
   - date of birth (eligibility is 18 to 30);
   - how you join (alone, group of 2–4, full team of 5), with the team name for a group or
     team;
   - dietary and accessibility needs (optional), and how you heard about the forum;
   - privacy consent.

   Keep, drop or add fields.

2. **Groups and teams.** Either each member registers separately and enters the same team name
   (my recommendation: everyone gives their own consent), or one person registers the whole
   team with the members' emails.
3. **Anonymous page-view counting** for visitors who refuse analytics: no identifier, no hash,
   no storage. The brief says to ask. Yes keeps total page views accurate; unique visitors and
   funnels would come only from those who accept.
4. **Domain** for cPanel, and www or not. Only needed for Phase 4.
5. **Data controller** for the Privacy Policy: the legal name, address and contact of the
   organisation responsible. Probably AIESEC in Belgium, as host of the three co-organisers.
6. **Supabase plan.** Before registrations open, I recommend Pro (about $25 a month): daily
   backups of the participants' data, more Realtime connections and no pausing. On Free I will
   add a weekly export and live updates that disconnect hidden tabs, but a data loss would be
   unrecoverable.
7. **Email notifications** (optional). They need a Resend account, a sending domain verified in
   it, and its API key as an Edge Function secret. Want them now or later?

Defaults I will use unless you say otherwise:

- **Time zone:** Europe/Brussels, the event's own setting. It follows the same rules as
  Europe/Paris.
- **Deploys:** GitHub Actions building and uploading to cPanel over FTPS. Shared hosting usually
  has no Node to build on the server, and the built files never go into the repository.
- **Branch:** all work happens on a branch, `admin-panel`. Database changes are additive only,
  so the live site keeps working at every step.
- **Charts:** hand-written SVG, with no chart library.
- **Libraries:** small ones loaded only with the admin: `@tanstack/react-virtual` for the
  5,000-row tables, and `cmdk` for the command palette. Editor text uses the existing safe
  format (`**bold**`, `*italic*`, `[link](url)`, `- ` lists) with a toolbar, not a heavy rich
  text editor.
