# Website structure

## Stack

Vite 8, React 18, TypeScript, Tailwind CSS v4, React Router 7, TanStack Query 5, supabase-js
(data, Realtime), React Hook Form + Zod (the two forms), lucide-react. Node 26 (`.nvmrc`).
ESLint 9 with jsx-a11y, Prettier.

| Command                                                     | Does                                                                                        |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `npm run dev`                                               | Dev server on http://localhost:5173                                                         |
| `npm run build` / `npm run preview`                         | Production build (takes a fresh content snapshot first) / serve it                          |
| `npm run lint`, `npm run typecheck`, `npm run format:check` | Checks (CI runs the first two)                                                              |
| `npm run test:rls`                                          | Database access rules, with the anon key (59 checks)                                        |
| `npm run snapshot:content`                                  | Save the published content to `src/content/snapshot.json` (runs before every build)         |
| `npm run seed:content`                                      | Write `supabase/seed-content.sql`: the interface copy, menus and SEO texts for the database |
| `npm run seed:images`                                       | Upload the placeholder images                                                               |
| `npm run brand:assets`                                      | Make the web logos and icons from `public/brand/youthspeak-logo.png`                        |
| `npm run brand:og-image`                                    | Make the default link-preview image `public/brand/og-image.jpg`                             |
| `npm run analytics:timezones`                               | Rebuild the time-zone → country table of the `track` Edge Function                          |

## Folders

```
src/
  app/          App.tsx (routes), providers, query client (seeded with the content)
    layout/     PublicLayout, Header, AnnouncementBar, MobileMenu, Footer, RouteEffects
  pages/        one file per route; Home's sections in pages/home/
  features/     data hooks and components per domain
    content/    the site content: one request, cache, live updates, interface copy (useT)
    consent/    cookie banner, settings panel, the stored choice
    analytics/  page-view tracker (loaded only after consent), form goals
    registration/, partners/ (inquiry form), forms/ (shared submit and consent helpers), …
  components/   shared UI: Button, Section, PageHero, Modal, Img, RichText, form/Fields, …
  content/      strings.ts (interface copy defaults), stringInfo.ts (their admin labels),
                seo.ts (page title defaults), snapshot.json (bundled content, generated)
  lib/          supabase client, types, images, links, date formatting, env
  styles/       tokens.css (design tokens), index.css (utilities, motion), fonts.css
  admin/        admin panel, its own code and stylesheet (see Admin panel below)
supabase/       migrations/, functions/ (track, consent), seed.sql, seed-content.sql (generated)
scripts/        snapshot-content, seed-content, seed-images, brand-assets, og-image,
                timezone-countries, test-rls
docs/           BRIEF, PLAN, EVENT, ARCHITECTURE, DATABASE, DEPLOYMENT, ADMIN-AUDIT
```

## Pages

| Path               | Status   | Content                                                                                                                                                                                                                                                      | Main call to action        |
| ------------------ | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------- |
| `/`                | Built    | Hero (text left; on the right a ticker above a glass card with Register and the countdown), partner logo marquee, about, the two themes, key figures, hackathon teaser with gold prizes, speakers preview, gallery, FAQ, closing banner                      | Register now               |
| `/speakers`        | Built    | All speakers. Glass card: photo, name with LinkedIn icon, job title, organisation with logo. Hovering a card lights its neon border and slides up the start of the bio; a click opens the full profile (bio, links, sessions), at `/speakers?speaker=<slug>` | Register to hear them live |
| `/agenda`          | Built    | Day tabs; filters by track and session type (sticky on desktop); timeline where sessions for everyone span the width and parallel sessions sit in track columns (a swipe row on phones)                                                                      | Save your spot             |
| `/hackathon`       | Built    | The concept, four steps (a numbered stepper), gold prizes, main partners (partner cards; profile at `/hackathon?partner=<slug>`)                                                                                                                             | Join the hackathon         |
| `/partners`        | Built    | All partners by tier (main partners larger). Card: logo, name, LinkedIn and website icons under it. Hovering lights the neon border and slides up the start of the description; a click opens the full profile, at `/partners?partner=<slug>`                | Become a partner           |
| `/partner-with-us` | Built    | Why partner (text and photo), audience figures, packages ("Choose Gold" fills in the form), testimonials, inquiry form with the contact email                                                                                                                | Send partnership inquiry   |
| `/register`        | Built    | "Who can join" with date and place, then the registration form; it follows the live state: open, full with a waitlist, or closed                                                                                                                             | —                          |
| `/privacy`         | Built    | The privacy policy (a draft until the organisation's details are filled in)                                                                                                                                                                                  | —                          |
| `/cookies`         | Built    | The cookie policy (draft text), the visitor's current settings with a button to change them, and every item the site stores, by category                                                                                                                     | Change cookie settings     |
| `/hackathon/apply` | Redirect | Goes to `/register`                                                                                                                                                                                                                                          | —                          |
| `/admin/*`         | Built    | The admin panel (see below): every piece of content with a live preview, registrations, inquiries, analytics, media, settings and the activity log                                                                                                           | —                          |
| anything else      | Built    | 404 page                                                                                                                                                                                                                                                     | —                          |

Every page is its own lazily loaded chunk. Initial JavaScript, gzipped: the app 79 KB, the
Supabase client 57 KB, React helpers 7 KB and the content snapshot 20 KB (loaded in parallel,
cached separately), 164 KB in total (budget: 200 KB). The cookie banner adds about 2.5 KB of that; its
settings panel (1.4 KB) and the tracker (1 KB) load only when needed. The form pages add 38 KB
for the form library. Visitors download nothing of the admin panel.

## Header and footer

- Menus come from the database (`nav_links`): the header menu (also the footer's Explore column)
  and the footer's Take part column. Labels and links are editable; a link can be a page of the
  site or a full address.
- Right of the navigation: **Partner with us** (white over the photo at the top of a page, ink
  once the header turns white on scroll), then **Register** (brand purple, hidden while
  registration is closed). On phones both sit in the menu.
- An optional **announcement** strip above the menu (settings: text, link, on/off). It folds
  away when the page scrolls; page heroes add its height (`--announcement-height`) to their top
  padding, so nothing jumps.
- Footer: logo and pitch, co-organisers, the two menus, contact and social links, copyright,
  the privacy and cookie policy links, and **Cookie settings** (reopens the settings panel on
  every page).

## Data

- **Nothing is hard-coded.** Event content comes from Supabase (see [DATABASE.md](DATABASE.md)).
  Interface copy (buttons and their links, labels, messages) comes from `site_strings`; every key
  has a default in `src/content/strings.ts`, used only when the database has no value.
  `useT()` reads them: `t('agenda.parallel', { count: 3 })`.
- **One request:** all published content comes from one Supabase function, `site_content()`
  (13 KB gzipped), held under one TanStack Query key. The per-domain hooks (`useSpeakers`,
  `usePageText('hackathon.concept')`, …) are slices of it (`useContent(select)`), so a page
  makes one request at most.
- **Instant first render** (stale-while-revalidate): the query starts with the newest content
  available without the network, the copy saved by the last visit (`ysf:content` in
  localStorage) or the snapshot bundled at build time, so pages render real content at once,
  without skeletons. The latest version is fetched in the background and patched in. If
  Supabase is slow or down, the site keeps showing that content; only images (stored in
  Supabase) are missing.
- **Live updates:** every content change bumps `content_version`. Open pages listen to that one
  row through Realtime, wait 150 ms for more changes, then fetch the content again. Measured: a
  change appears on an open page about 0.85 seconds after it is saved. The connection starts
  once the page is idle, is released after a minute in a hidden tab, and catches up after any
  reconnect.
- **Forms:** registration and partnership inquiry. They validate in the browser with the same
  rules as the database (Zod), then insert directly. Visitors can only insert and never read
  back. Each form has a hidden honeypot field and a GDPR consent checkbox linking to the privacy
  policy. The database rate-limits per network, checks age and capacity, and sets status and
  consent time. The thank-you shows at once (optimistic). If the database refuses, the form comes
  back filled in, with the reason above it. Once the database confirms, a visitor who accepted
  analytics also counts as a goal for the conversion funnel (no personal data).
- Profiles in a modal keep their slug in the URL (`useProfileParam` in `src/lib/`): links can
  open them, the back button closes them, and closing a profile opened from a link stays on
  the page.
- Sections hide themselves when their content isn't published and show an "announced soon"
  message for empty lists.

## Search engines and link previews

- Every public page is its own HTML file, written after the build (`scripts/prerender.mjs`):
  `index.html`, `speakers.html`, `agenda.html`… each with that page's title, description,
  canonical address and Open Graph tags from the content snapshot, so crawlers and chat apps
  that run no JavaScript see them and every page answers 200. The tags carry `data-rh`, so the
  app replaces them instead of adding duplicates. The same script writes `404.html` (noindex),
  `admin.html`, `robots.txt` (everything but `/admin`; nothing on staging), `sitemap.xml` and,
  for cPanel, the `.htaccess` (see [SETUP.md](SETUP.md)).
- **Security headers on cPanel**: HTTPS only (HSTS), `nosniff`, a strict referrer policy,
  framing by the site itself only (the admin's preview), a permissions policy, and a Content
  Security Policy that allows scripts, styles, fonts and frames from the site alone, and
  connections and images from the site and the Supabase project. Zod runs without `eval`
  (`src/lib/zod.ts`), so the policy needs no exception.
- Each page sets its own title, description and preview image from its `seo.<page>` text
  (`components/Seo.tsx`), falling back to the site defaults and then to `src/content/seo.ts`.
- The default preview image is `public/brand/og-image.jpg` (the logo on the brand gradient);
  settings and pages can use their own.

## Cookie consent and analytics

- **What the site stores:** no cookies. Strictly necessary items in the browser's storage (the
  cookie choice, the content cache, a reload flag, the admin sign-in) and, only with analytics
  consent, a random visit id in sessionStorage. The list is the `cookie_items` table, shown in the
  settings panel and on `/cookies`.
- **Banner** (`features/consent`): shown on the first visit, and again when the policy version
  changes (raised in the admin: open pages show it within a second) or the choice is older than
  the re-prompt period (settings, default 6 months). Three buttons: Accept all and Reject all, the
  same size and style, and Customize. The settings panel has a switch per category (strictly
  necessary locked on; external media appears once the admin lists an item) with the list of
  what each stores; Esc closes it and focus returns. Cookie settings in the footer reopens it on
  every page, so withdrawing takes two clicks. The choice is kept in localStorage (`ysf:consent`:
  random id, policy version, time, categories), applies at once in every open tab, and each
  decision is logged anonymously through the `consent` Edge Function.
- **Layout:** a compact bottom sheet on phones (the title for screen readers only, two lines of
  text, three buttons), a slim bar from 640 px (text beside the buttons) and a bottom-left card
  from 1024 px. It overlays the page. While it is up the home hero keeps its room free
  (`--consent-height`) and short screens tighten the hero (`short:` variant), so the Register
  button is never under the banner (checked from 360×740 to 1440×900). It follows the light or
  dark preference, takes focus when it opens (a labelled dialog), and Esc leaves it open.
- **Browser signals:** Global Privacy Control or Do Not Track count as refusing analytics; the
  banner is not shown when there is nothing else to ask, and the analytics switch stays off with
  a note.
- **Tracker** (`features/analytics`): its code loads only once analytics are allowed, and it stops
  and deletes the visit id the moment they are withdrawn. Production builds only, never for
  automated browsers or the organising team (`ysf:exclude-analytics`, set at admin sign-in).
  It sends beacons to the `track` Edge Function: a page view on each route (path, title, the
  visit's referring site and campaign tags, viewport width, device, time zone), the engaged
  time (time the page was visible, sent when it is hidden or left) and a goal when a form is
  sent. A visit ends after 30 idle minutes, or when the page is opened from another site or
  campaign. What is stored and how the dashboard reads it: [DATABASE.md](DATABASE.md).

## Admin panel (`/admin`)

Built in parts 3A (sign-in, shell, Dashboard), 3B (content editing with a live preview), 3C
(registrations and partnership inquiries) and 3D (analytics, media library, settings, activity
log), all done.

- **Own bundle:** `src/admin/` loads on its own (the shell 26 KB gzipped, each screen 3–12 KB
  more when first opened, drag and drop 13 KB) with its own Tailwind build
  (`src/admin/admin.css`, 8 KB); the public stylesheet skips `src/admin` (`@source not`).
  Visitors download none of it, and `/admin` is marked `noindex`.
- **Sign-in** (Supabase Auth): an email link (no password needed) or a password, which anyone
  signed in can set from the account menu; "Forgot your password?" sends a reset link to
  `/admin/set-password`. Only invited addresses can create an account (`admin_invites`); a
  signed-in account without a role sees a friendly "no access" screen. Email links only work for
  addresses listed in Supabase → Authentication → URL Configuration: the Site URL and the
  Redirect URLs `http://localhost:5173/**`, `http://localhost:4173/**` and the live site's
  address followed by `/**`.
- **Roles:** admins can do everything; editors edit content and handle submissions, but cannot
  change settings (registration open or closed included), delete submissions or invite people.
  The database enforces this; the admin only hides or disables what a role cannot do.
- **Shell:** a sidebar that folds to icons (`[`), a drawer on phones and tablets, and a top bar
  with search, the live site, the theme (light, dark or like the device) and the account menu.
  Toasts confirm every action and report every error; an offline bar says when nothing can be
  saved. Skeletons while loading, designed empty and error states.
- **Command palette** (`Ctrl/⌘ K`): every screen, actions (open or close registration, theme,
  live site, sign out) and registrations by name or email. Shortcuts: `?` lists them, `G` then a
  letter jumps to a screen (`G D` Dashboard, `G R` Registrations…).
- **Dashboard:** registrations (total, today, last 7 days, places against the capacity), unread
  inquiries, visitors today and live now; a chart of registrations per day (30 days, 90 days, all);
  registrations by status, country, occupation, how they join, how they heard of the forum and
  organisation; recent activity; and the registration open/closed switch (admins). The numbers
  are counted in the database (`admin_registration_stats()`).
- **Live:** new or changed registrations, inquiries and content arrive through Realtime and
  refresh what is on screen; a new submission also shows a toast. After a dropped connection,
  everything is fetched again. Signing in also sets `ysf:exclude-analytics`, so the team's own
  visits to the site are not counted. Bursts (a bulk change of thousands of registrations) are
  applied together, and above 200 changes the list is simply fetched again.
- **Content editors** (`src/admin/content/`): one screen per collection (speakers, partners,
  packages, gallery, FAQs, key figures, testimonials, hackathon items, menus, cookie list) and the
  agenda (sessions with their speakers, days, tracks), all described in `collections.ts`; Pages
  (`/admin/content`: every page's text, section by section, plus the Home hero and each page's
  search and link preview); Interface text (`/admin/copy`: every short text, grouped, with the
  built-in defaults). Lists: drag and drop (or the keyboard) to reorder, a switch to show or
  hide, rename in place, duplicate, delete with Undo (what went with it, such as a session's
  speakers, comes back too). Editors: text, the site's safe rich text with a toolbar (bold,
  italic, links, lists, headings in long texts), links checked as they are typed, dates and times
  on the event's clock, images uploaded with a crop (sizes made as WebP in the browser, alt text
  required; the hero is cropped twice, wide and tall), toggles and choices. Save with the button
  or Ctrl/⌘ S; "Saved · live" means visitors see it within a second or two.
- **Live preview:** beside the editors (screens 1280 px wide or more) the real site runs in a
  frame (`?preview=1`) at desktop, tablet or phone width. A small bridge loaded only inside that
  frame (`src/features/preview/`, 2 KB) puts the unsaved draft on top of the site content, so
  every change shows as it is typed. Clicking a part of the page opens its fields; opening a
  section scrolls the preview to it. Links do not navigate inside the frame.
- **Safety:** leaving a screen (link, palette, shortcut, closing the tab) with unsaved changes
  asks first. Every item has a version history (who changed what, when) with "restore this
  version" into the editor. Saving checks that nobody saved the same item since it was opened;
  if someone did, it says so and offers to load their version or save anyway (only the fields
  changed here are written, so their other changes stay). An open editor also warns the moment
  someone else saves the item.
- **Registrations:** every registration (fetched 1,000 at a time; tested with 5,200) in a table
  that renders only the visible rows. Search, filters (status, country, occupation, how they
  join, dates, same email more than once), sort by any column, choose the columns. A panel per
  person: all answers, status buttons, check-in, notes, the others in the same team, duplicates,
  previous/next. Select rows (Shift-click for a range) to change the status (with Undo), copy
  the emails, export or delete (admins). Exports: CSV (opens in Excel with accents intact) and
  real Excel files, made in the browser; values that look like formulas are neutralised. New
  registrations appear live, highlighted.
- **Partnership inquiries:** an inbox (unread first in bold, opening one marks it read, a reply
  by email prepared with the message quoted, notes, stage) and a pipeline by stage (drag cards or
  choose the stage). CSV or Excel export.
- **Analytics:** today, yesterday, 7, 30 or 90 days, 12 months or any period, each compared with
  the period before; visitors, page views, visits, bounce rate and time per visit; the chart
  (hourly up to two days); pages with their trend and their own chart; sources, campaigns,
  countries, devices, browsers and systems; the registration and inquiry funnels, also by
  source; who is on the site now; the cookie choices and the consent rate. Export as CSV or
  Excel.
- **Media library:** every uploaded image with its sizes and where it is used. Upload, replace
  (the new image gets a new address and every place that used the old one switches to it),
  copy the address, delete (a warning, and typing "delete", when it is still in use), and
  "Delete unused" for every image nothing shows.
- **Image files follow their content** (`src/admin/content/storage.ts`, `uploads.ts`): a
  deleted item's images are deleted once its Undo is no longer offered; a save deletes the
  images it replaced or removed; uploads that are never saved are deleted when the editor
  closes. Only images nothing else shows go (a duplicate shares its photo), and never the hero,
  whose file names are fixed. Old versions in the history can point to deleted images.
- **Settings:** every event setting (the event, registration, hackathon, announcement bar,
  contact and social media, organisers, search and sharing, cookie consent with "bump the policy
  version"); the team (roles, removing access) and invitations; personal data requests (find
  everything under an email address, download it as JSON, delete it).
- **Activity log:** every content change with who, when and exactly what changed (before and
  after), filters, and Undo (`revert_content_change`).

## Design

- **Tokens** (`src/styles/tokens.css`): brand colours (purple `#7552cc`, its dark, light and
  tint shades, ink `#0a0e14`), plus gold for the hackathon prizes only and neon purple for the
  hover border of speaker and partner cards only. Poppins, self-hosted. Fluid type scale from
  360 to 1200 px. 12 px card radius.
- **Glass cards:** `glass` + a tone (`glass-light`, `glass-dark`, `glass-smoke`, `glass-purple`,
  `glass-ink`, `glass-gold`). `moving-border` makes a bright arc travel around the border
  (`moving-border-hover`: only on hover).
- **Motion:** cards lift and jiggle on hover (`hover-lift`, mouse only). Speaker and partner
  cards instead lift and light up with a neon-purple border that races round, without jiggle
  (`hover-neon`, also on keyboard focus). Key figures count up each time they scroll into view;
  partner logos and the hero ticker scroll as marquees; content fades in on scroll (`Reveal`).
  Everything stops for people who prefer reduced motion.
- **White sections** get subtle brand graphics behind them (`Section decor="waves" | "ripples" |
"bubbles"`).
- **Admin text** (`RichText`): `**words**` are highlighted (white bold on solid brand purple;
  bold instead in the privacy policy), `*words*` italic, `[label](link)` links, `## ` headings,
  `- ` lists. Rendered as React elements, never as HTML.
- **Forms** (`components/form/Fields.tsx`): visible labels, hints and errors tied to their
  fields, choices as cards, 16 px inputs (no zoom on phones), errors focus the first field.
- **Profile links** (`ProfileLink`): square brand-purple icons; LinkedIn is Font Awesome's
  square LinkedIn icon (CC BY 4.0), Instagram and website are matching squares. The footer keeps
  outline social icons.
- No decorative generic icons on cards (feedback 2026-12-02); icons are used for actions,
  status (form sent, registration closed) and facts (date, place).

## Accessibility and performance

- Semantic landmarks, one `h1` per page, skip link, visible focus ring, focus moved to the main
  content after navigation, 44 px touch targets, WCAG AA contrast.
- Modals use the native `<dialog>` (focus trap, Esc, focus returns to the trigger).
- Images: responsive WebP sizes with explicit dimensions, lazy below the fold; the hero image is
  preloaded.
- Layout pitfalls already met: give grids `grid-cols-1` on phones when a child scrolls sideways,
  and never put `overflow: hidden` on an ancestor of a sticky element.
