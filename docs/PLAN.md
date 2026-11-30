# Build plan

Agreed on 2026-11-23, refining [BRIEF.md](BRIEF.md). Open questions were answered with the defaults:
English only · works on the Supabase Free plan (daily keep-alive ping) · hackathon form adds optional
team name and motivation.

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
    they come back into view. All motion stops for people who prefer reduced motion.
14. **Highlights in admin text**: `**words**` are shown in brand purple (hero, About, headings).
    `event_settings.registration_note` is the line under the hero's Register button.
15. **Hosting on GitHub Pages** (2026-11-30, instead of cPanel/FTPS for now): repository
    `aiesec-ysf/ysfeurope`, site at https://aiesec-ysf.github.io/ysfeurope/.
    `.github/workflows/pages.yml` deploys every push to `main` after lint, type check and build
    pass. The build gets `BASE_PATH=/ysfeurope/` and the Supabase URL and anon key from
    repository secrets. Pages has no URL rewrites, so deep links are served by `404.html` (a copy
    of the app): they work for visitors but answer with status 404 until Phase 6 prerenders a
    real file per page.

## Phases (★ = checkpoint for feedback)

0. Prerequisites — Node, Git, GitHub repo, Supabase project, logo files.
1. Foundation — tooling, tokens, fonts, routing, layout, 404, env validation.
2. Database — migrations, RLS, buckets, `reorder_items`, types, seed data and images, RLS test.
3. Design system + Home ★ design sign-off at 360/768/1024/1440 px.
4. Remaining public pages and forms ★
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
