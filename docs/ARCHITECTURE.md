# Website structure

## Stack

Vite 8, React 18, TypeScript, Tailwind CSS v4, React Router 7, TanStack Query 5, supabase-js,
React Hook Form + Zod (forms, Phase 4), lucide-react. Node 26 (`.nvmrc`). ESLint 9 with
jsx-a11y, Prettier.

| Command                                                     | Does                                                                 |
| ----------------------------------------------------------- | -------------------------------------------------------------------- |
| `npm run dev`                                               | Dev server on http://localhost:5173                                  |
| `npm run build` / `npm run preview`                         | Production build / serve it                                          |
| `npm run lint`, `npm run typecheck`, `npm run format:check` | Checks (CI runs the first two)                                       |
| `npm run test:rls`                                          | Database access rules, with the anon key                             |
| `npm run seed:images`                                       | Upload the placeholder images                                        |
| `npm run brand:assets`                                      | Make the web logos and icons from `public/brand/youthspeak-logo.png` |

## Folders

```
src/
  app/          App.tsx (routes), providers, query client
    layout/     PublicLayout, Header, MobileMenu, Footer, RouteEffects (scroll and focus)
  pages/        one file per route; Home's sections in pages/home/
  features/     data hooks and components per domain (agenda, speakers, hackathon, …)
  components/   shared UI: Button, Section, SectionHeading, PageHero, Modal, Img, Ticker, …
  content/      ui.ts (interface copy, navigation, calls to action), seo.ts (page titles)
  lib/          supabase client, types, images, date formatting, env
  styles/       tokens.css (design tokens), index.css (utilities, motion), fonts.css
  admin/        admin panel (Phase 5), its own bundle
supabase/       migrations/, seed.sql
scripts/        seed-images, brand-assets, test-rls
docs/           BRIEF, PLAN, EVENT, ARCHITECTURE, DATABASE, DEPLOYMENT
```

## Pages

| Path               | Status   | Content                                                                                                                                                                                                                                                      | Main call to action        |
| ------------------ | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------- |
| `/`                | Built    | Hero (text left; on the right a ticker above a glass card with Register and the countdown), partner logo marquee, about, the two themes, key figures, hackathon teaser with gold prizes, speakers preview, gallery, FAQ, closing banner                      | Register now               |
| `/speakers`        | Built    | All speakers. Glass card: photo, name with LinkedIn icon, job title, organisation with logo. Hovering a card lights its neon border and slides up the start of the bio; a click opens the full profile (bio, links, sessions), at `/speakers?speaker=<slug>` | Register to hear them live |
| `/agenda`          | Built    | Day tabs; filters by track and session type (sticky on desktop); timeline where sessions for everyone span the width and parallel sessions sit in track columns (a swipe row on phones)                                                                      | Save your spot             |
| `/hackathon`       | Built    | The concept, four steps (a numbered stepper), gold prizes, main partners (partner cards; profile at `/hackathon?partner=<slug>`)                                                                                                                             | Join the hackathon         |
| `/partners`        | Built    | All partners by tier (main partners larger). Card: logo, name, LinkedIn and website icons under it. Hovering lights the neon border and slides up the start of the description; a click opens the full profile, at `/partners?partner=<slug>`                | Become a partner           |
| `/partner-with-us` | Phase 4  | Value, audience, packages, testimonials, inquiry form                                                                                                                                                                                                        | Send partnership inquiry   |
| `/register`        | Phase 4  | Registration form (alone, group of 2–4 or team of 5)                                                                                                                                                                                                         | —                          |
| `/hackathon/apply` | Redirect | Goes to `/register`                                                                                                                                                                                                                                          | —                          |
| `/admin/*`         | Phase 5  | Admin panel                                                                                                                                                                                                                                                  | —                          |
| anything else      | Built    | 404 page                                                                                                                                                                                                                                                     | —                          |

Every page is its own lazily loaded chunk. Initial JavaScript is about 115 KB gzipped (budget:
200 KB).

## Header and footer

- Navigation: Home, Speakers, Agenda, Hackathon, Partners.
- Right of the navigation: **Partner with us** (white over the photo at the top of a page, ink
  once the header turns white on scroll), then **Register** (brand purple). On phones both sit in
  the menu.
- Footer: logo and pitch, co-organisers, Explore (the navigation), Take part (Register now, How
  the hackathon works, Become a partner), contact and social links.

## Data

- Event content is never hard-coded: it comes from Supabase (see [DATABASE.md](DATABASE.md)).
  Interface copy (buttons, labels, empty states) is in `src/content/ui.ts`.
- One `queryOptions` per domain in `src/features/*/use*.ts`; `select` slices a shared query (for
  example the hackathon items by kind), so a page makes few requests.
- Page copy is fetched by key (`usePageText('hackathon.concept')`).
- Profiles in a modal keep their slug in the URL (`useProfileParam` in `src/lib/`): links can
  open them, the back button closes them, and closing a profile opened from a link stays on
  the page.
- Sections handle loading (skeletons), errors (inline retry) and empty lists (an "announced soon"
  message), and hide themselves when their content isn't published.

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
- **Highlights:** `**words**` in admin text become a `<mark>`: white bold text on solid brand
  purple, as tall as the text, square corners (`mark-brand`).
- **Profile links** (`ProfileLink`): square brand-purple icons; LinkedIn is Font Awesome's
  square LinkedIn icon (CC BY 4.0), Instagram and website are matching squares. The footer keeps
  outline social icons.
- No decorative generic icons on cards (feedback 2026-12-02); icons are used for actions only
  (arrows, close, social links).

## Accessibility and performance

- Semantic landmarks, one `h1` per page, skip link, visible focus ring, focus moved to the main
  content after navigation, 44 px touch targets, WCAG AA contrast.
- Modals use the native `<dialog>` (focus trap, Esc, focus returns to the trigger).
- Images: responsive WebP sizes with explicit dimensions, lazy below the fold; the hero image is
  preloaded.
- Layout pitfalls already met: give grids `grid-cols-1` on phones when a child scrolls sideways,
  and never put `overflow: hidden` on an ancestor of a sticky element.
