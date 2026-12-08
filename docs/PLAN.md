# Build plan

Agreed on 2026-11-23, refining [BRIEF.md](BRIEF.md). Open questions were answered with the defaults:
English only · works on the Supabase Free plan (daily keep-alive ping) · hackathon form adds optional
team name and motivation.

Reference: [EVENT.md](EVENT.md) (the event itself), [ARCHITECTURE.md](ARCHITECTURE.md) (pages,
folders, design), [DATABASE.md](DATABASE.md) (tables, access rules, migrations),
[DEPLOYMENT.md](DEPLOYMENT.md) (GitHub Pages pipeline), [ADMIN-AUDIT.md](ADMIN-AUDIT.md) (admin
panel: Phase 0 audit and content model).

## Environment

- Supabase project in region **eu-west-1 (Ireland)**, Free plan. Its URL and anon key live only in
  `.env.local` and in the GitHub secrets, never in the repo. Migrations in `supabase/migrations/`
  are named after the versions recorded in the project, so the Supabase CLI sees them as already
  applied.
- Logo: the official file is `public/brand/youthspeak-logo.png`. `npm run brand:assets` makes the
  web versions and the icons from it; the white version is the same file with a CSS filter.
- Placeholder photos: Unsplash (free licence), uploaded by `npm run seed:images`; partner logos
  are generated for fictional companies.

## Changes and additions to the brief

1. **Node 26 LTS** instead of Node 20 (end-of-life since April 2026). CI reads `.nvmrc`.
2. **Tailwind v4**: all tokens live once in `src/styles/tokens.css` (`@theme`); there is no
   `tailwind.config.ts`.
3. **React Router 7** (v8 requires React 19, and the brief fixes React 18). **ESLint 9**, because
   `eslint-plugin-jsx-a11y` does not support ESLint 10 yet.
4. **Prerendered page shells**: each public route is rendered to its own HTML file at build time
   (layout, hero, headings, skeletons, page meta/OG tags — no data). React hydrates and loads live
   content from Supabase. Fast first paint/LCP, and link previews work for crawlers without JS.
5. **Hero image at a fixed Storage path** (`site/hero/landscape-*.webp`, `site/hero/portrait-*.webp`)
   so the static HTML can preload it; admins replace it in place (short cache on those files).
6. **One registration for the forum and the hackathon** (feedback 2026-11-30): every participant
   is in the hackathon, in teams of five. `/hackathon/apply` redirects to `/register`. Phase 4
   adds "alone / group of 2–4 / full team of 5" and a team name to the registration form and
   removes the `hackathon_applications` table. The partner inquiry form is inline on
   `/partner-with-us`.
7. **Extra tables** so no content is hard-coded: `session_speakers`, `page_texts`, `key_figures`,
   `testimonials`, `hackathon_items`; `faqs.category`.
8. **Image sizes generated at upload** (480/960/1600 px WebP; logos 300/600). Supabase image
   transformations can be switched on with `VITE_SUPABASE_IMAGE_TRANSFORMS=true` on Pro.
9. **`.htaccess`** serves each prerendered file directly, the app shell for `/admin/*`, and a real
   404 for unknown URLs.
10. **New logins have no role** until an admin assigns one.
11. **Parallel tracks** (feedback 2026-11-30): a `tracks` table (any number of tracks). A session
    without a track is for everyone; sessions in different tracks that start at the same time run
    in parallel. Deleting a track that still has sessions is refused.
12. **Co-organisers**: `event_settings.organisers`, a list of names with websites (footer and the
    Event structured data).
13. **Look and motion** (feedback 2026-11-30): glass cards with a slowly moving border (on agenda
    cards only on hover); subtle brand-purple graphics behind white sections; partner logos
    scroll in a marquee that pauses on hover and keyboard focus; key figures count up each time
    they come back into view. Cards lift and jiggle slightly on hover (mouse only). Hackathon
    prizes use gold (the only colour outside the brand palette). All motion stops for people
    who prefer reduced motion.
14. **Highlights in admin text**: `**words**` become a <mark>: white bold text on a solid
    brand-purple block as tall as the text, square corners (feedback 2026-12-02, replacing the
    earlier marker stroke). `event_settings.registration_note` ("A · B · C") scrolls as a
    ticker above the hero's action card.
15. **Home vs Agenda** (feedback 2026-12-02): the agenda lives only on `/agenda` (day tabs,
    track and session-type filters, full timeline); Home has no agenda or practical-info block.
16. **Hosting on GitHub Pages** (2026-11-30, instead of cPanel/FTPS for now): repository
    `aiesec-ysf/ysfeurope`, site at https://aiesec-ysf.github.io/ysfeurope/.
    `.github/workflows/pages.yml` deploys every push to `main` after lint, type check and build
    pass. The build gets `BASE_PATH=/ysfeurope/` and the Supabase URL and anon key from
    repository secrets. Each page is its own HTML file (`scripts/prerender.mjs`, 2026-12-07), so
    deep links answer 200; other addresses get `404.html`, the app, with status 404.
17. **Partner with us in the header** (feedback 2026-12-02): no longer in the navigation; a button
    left of Register, styled the same but contrasting (white over the hero, ink on the white
    header). Both buttons are in the phone menu.
18. **Speakers page** (feedback 2026-12-02): each card shows the name with a LinkedIn icon, the
    job title, and the organisation with its square logo (`speakers.organisation_logo`). On hover
    a small card with the start of the bio slides up over the photo; a click opens the full
    profile (bio, links, the speaker's sessions), whose URL `?speaker=<slug>` the back button
    closes.
19. **Hackathon page** (feedback 2026-12-02): the concept, four steps with when they happen,
    the gold prizes and the main partners (tier `main`). The brief's timeline, rules, jury and
    FAQ are not shown; their content stays in the database. Each step number sits at the middle
    of its card: above it on desktop, beside it on phones.
20. **Speaker and partner cards** (feedback 2026-12-02): glass cards that, on hover or keyboard
    focus, lift and light up with a vibrant neon-purple border that races round (`hover-neon`,
    neon colours used nowhere else); no jiggle on these cards. LinkedIn links use Font Awesome's
    square LinkedIn icon (CC BY 4.0); Instagram and website links use matching square icons.
21. **Partners page** (feedback 2026-12-02): every published partner, grouped by tier (main
    partners larger). A card shows the logo, the name and, under it, the LinkedIn and website
    icons; on hover the start of the description slides up over the logo; a click opens the
    full profile at `?partner=<slug>` (new columns `partners.slug` and
    `partners.linkedin_url`). The main partners on the Hackathon page use the same cards and
    profile. The brief's "why partners join" text (`partners.why_join`) is not shown; it stays
    in the database.
22. **Admin panel brief** (2026-12-04): a full admin for every piece of content, registrations,
    partnership inquiries, first-party analytics with a cookie consent banner, instant updates
    on open pages, and hosting on cPanel. It replaces Phase 5 below and runs in its own phases:
    0 audit ([ADMIN-AUDIT.md](ADMIN-AUDIT.md), done) → 1 data model and security (done, see
    [DATABASE.md](DATABASE.md)) → 2A public site integration (done: one-request content,
    instant first render, live updates, Register, Partner with us and Privacy pages, see
    [ARCHITECTURE.md](ARCHITECTURE.md)) → 2B analytics (done: cookie banner and settings,
    Cookie policy page, first-party tracker after consent, `track` and `consent` Edge
    Functions, the dashboard's database functions) → 3 admin panel (done: 3A sign-in, shell and
    Dashboard; 3B content editing with a live preview; 3C registrations and inquiries; 3D
    analytics, media, settings and activity log) → 4 cPanel deployment (ready: FTPS workflow, `.htaccess`, a file
    per page, robots and sitemap, [SETUP.md](SETUP.md) and [TESTING.md](TESTING.md); it starts
    once the hosting is set up).
    Work happens on the `admin-panel` branch; database changes are additive, so the live site
    keeps working. Decisions taken: the registration fields proposed in the audit, each group or
    team member registers separately with the same team name, accounts by invitation only, no
    anonymous counting of visitors who refuse analytics. Visitor countries come from the
    browser's time zone (the platform gives Edge Functions no IP geolocation).

## Phases (★ = checkpoint for feedback)

0. Prerequisites — Node, Git, GitHub repo, Supabase project, logo files.
1. Foundation — tooling, tokens, fonts, routing, layout, 404, env validation.
2. Database — migrations, RLS, buckets, `reorder_items`, types, seed data and images, RLS test.
3. Design system + Home ★ design sign-off at 360/768/1024/1440 px.
4. Remaining public pages and forms ★ (Agenda, Speakers, Hackathon and Partners done; Partner
   with us and Register to go)
5. Admin panel ★ add a partner, edit a session, upload photos — live without a rebuild.
6. SEO, accessibility and performance pass — prerender, meta, JSON-LD, sitemap/robots, `.htaccess`,
   Lighthouse + axe.
7. CI/CD and first deploy ★ live on the subdomain.
8. Docs — README and ADMIN-GUIDE.

## Verification of "Done when"

| Item                                              | Check                                                              |
| ------------------------------------------------- | ------------------------------------------------------------------ |
| Six pages, mobile + desktop, one CTA each         | Browser checks at 4 widths, screenshots at each ★                  |
| Design follows reference with YouthSpeak branding | Sign-off at the Phase 3 ★                                          |
| Admin changes live without redeploy               | On the live site: add partner, edit session, upload photos, reload |
| Forms save; anon can't read submissions           | Real submissions + `npm run test:rls`                              |
| Push to main deploys; failing build doesn't       | Deliberately broken run: deploy job never starts                   |
| Route refresh works on cPanel                     | Hard-refresh every route on the live site                          |
| Lighthouse 90+ mobile                             | Against the live site, every page                                  |
