# Build prompt: Regional YouthSpeak Forum website

> The original brief, kept verbatim for reference. Decisions that refine it are in [PLAN.md](PLAN.md).

## 1. What we are building

A fast, mobile-first **React web application** for the **Regional YouthSpeak Forum** (organised by AIESEC). It has a public website and a password-protected **admin panel**. All content is stored in **Supabase**, the site is hosted on **cPanel shared hosting**, and deployments run automatically through a **GitHub Actions CI/CD pipeline**.

For the next 4 months the team will constantly add partner logos and photos and change the agenda. **Content changes made in the admin panel must appear on the live site immediately, without a redeploy.** The pipeline is only for code changes.

---

## 2. Tech stack (use exactly this)

| Area | Choice |
|---|---|
| Build tool | **Vite** + **React 18** + **TypeScript** |
| Styling | **Tailwind CSS**, with the design tokens from section 4 in `tailwind.config` |
| Routing | **React Router** with lazy-loaded routes |
| Data fetching | **@supabase/supabase-js** + **TanStack Query** (caching, loading and error states) |
| Forms | **React Hook Form** + **Zod** validation |
| Icons | **lucide-react** |
| Hosting | **cPanel** (Apache), as a static build in the subdomain folder |
| CI/CD | **GitHub Actions** → FTPS deploy |

The site is a static SPA. There is **no Node.js server** on the hosting. All dynamic data comes from Supabase directly in the browser.

---

## 3. Pages, content and calls to action

Every page must have **one clear primary CTA**, visible above the fold, and repeated at the bottom of the page. Use placeholder text and images for now (see section 7). The real data will be entered later through the admin panel.

| Page | Route | Content | Primary CTA |
|---|---|---|---|
| **Home** | `/` | Full-screen hero (event name, one-line pitch, date, city, **countdown timer**), partner logo strip under the hero, "About the forum", key numbers (participants, speakers, partners), short previews of speakers, agenda and hackathon, photo gallery, FAQ, final CTA banner | **Register now** |
| **Speakers** | `/speakers` | Grid of speaker cards (photo, name, role, organisation); click opens a modal with bio and social links | **Register to hear them live** |
| **Agenda** | `/agenda` | Tabs per day; timeline of sessions (time, title, type badge: keynote/panel/workshop/break, speaker, room); filter by session type | **Save your spot** |
| **Partners** | `/partners` | Partners grouped by tier (Main, Gold, Silver, Community), logos linking to partner websites, short "why partners join" text | **Become a partner** (→ `/partner-with-us`) |
| **The Hackathon** | `/hackathon` | Challenge description, timeline, prizes, rules, jury, team size/eligibility, FAQ | **Apply for the hackathon** |
| **Partner with us** | `/partner-with-us` | Value proposition, audience numbers, partnership packages (cards with benefits), testimonials, contact form (company, name, email, phone, package of interest, message) | **Send partnership inquiry** |
| **Admin** | `/admin` | See section 5 | — |

Global elements:
- **Sticky header** with the logo, navigation links and a "Register" button. It is transparent over the hero and becomes solid white on scroll. On mobile it becomes a hamburger menu.
- **Footer** with the logo, navigation, social links (Instagram, LinkedIn, Facebook), contact email, AIESEC credit, and copyright.
- A **404 page** with a link back home.

Registration and hackathon applications are saved to Supabase tables (section 6) and show a success screen. Keep the form short: name, email, university/organisation, city, and a consent checkbox.

---

## 4. Design system

**Visual reference:** https://internationaltalentamsterdam.nl. Follow its layout language, but use YouthSpeak branding instead of its red and blue.

### What to take from the reference
- A **full-bleed photo hero** with a dark gradient overlay and a very large, bold white headline aligned left, with a short description and the date below it.
- A **partner logo strip** on a white band directly under the hero.
- **Section headings** that are large and bold, with a **short colored accent line** (about 48×3px) underneath.
- Small **uppercase eyebrow labels** in the accent color above headings (e.g. "PRACTICAL INFORMATION").
- **Split layouts**: image on one side and text on the other, alternating left and right between sections.
- **Highlight cards** in a row: image on top, a short accent line, a bold title, and 2–3 lines of text.
- **Alternating section backgrounds**: white and very light grey.
- **Buttons**: uppercase with wide letter spacing and a solid fill. We'll use slightly rounded corners (6px) to match the friendlier YouthSpeak style.
- Generous whitespace and a clean, editorial feel.

### Brand tokens
Taken from the YouthSpeak logo:

```
--color-primary:        #7552CC   /* YouthSpeak purple: buttons, accents, links */
--color-primary-dark:   #5B3DAA   /* hover / pressed */
--color-primary-light:  #987DD9
--color-primary-tint:   #DDD4F2   /* badges, subtle backgrounds */
--color-ink:            #0A0E14   /* headings and body text */
--color-muted:          #5B6170   /* secondary text */
--color-surface:        #FFFFFF
--color-surface-alt:    #F5F3FA   /* alternating sections */
--hero-overlay:         linear-gradient(90deg, rgba(10,14,20,.85) 0%, rgba(117,82,204,.45) 100%)
```

- **Font:** **Poppins**, self-hosted (400, 500, 600, 700) with `font-display: swap`. Do not load it from the Google Fonts CDN.
- **Type scale** (desktop / mobile): H1 72/44px bold · H2 48/32px semibold · H3 24/20px semibold · body 16–18px · eyebrow 13px uppercase, letter-spacing 0.12em.
- **Spacing:** 8px base grid; section padding 96px on desktop and 64px on mobile; max content width 1200px.
- **Radius:** 6px for buttons and inputs, 12px for cards. **Shadows:** soft and used rarely (cards on hover only).
- **Motion:** subtle fade/slide-up on scroll (IntersectionObserver, around 300ms), lift on card hover. Respect `prefers-reduced-motion`.
- **Logo:** use `youthspeak-logo.png` in the header (height about 48px), the footer and the favicon. Put it in `/public/brand/`. Also create a horizontal version (icon + "YOUTH SPEAK" text) for the header if it fits better. Use a white version of the logo on dark backgrounds. Never stretch or recolor it into colors other than purple or white.

Put all tokens in one place (`tailwind.config.ts` plus `src/styles/tokens.css`) and build reusable components: `Button`, `SectionHeading` (eyebrow + title + accent line), `Card`, `Badge`, `Modal`, `Tabs`, `LogoStrip`, `CTABanner`, `PageHero`.

---

## 5. Admin panel (`/admin`)

- **Login** with Supabase Auth (email + password). There is no public sign-up; admins are invited from the Supabase dashboard.
- **Roles:** `admin` (everything) and `editor` (content only, no user or settings management), stored in a `profiles` table.
- **Dashboard** with counts: registrations, hackathon applications, partner inquiries.
- **CRUD screens** for: speakers, agenda sessions, partners (with tier), gallery photos, FAQ, partnership packages, and event settings (event name, date, venue, hero text, registration open/closed).
- **Image upload** with drag-and-drop and preview. Images are **resized and converted to WebP in the browser before upload** (max 1600px wide; logos max 600px) and stored in Supabase Storage.
- **Drag-and-drop reordering** for speakers, partners and gallery.
- A **published/draft** toggle on every item.
- **Views of submissions** (registrations, applications, inquiries) with search and **CSV export**.
- Confirmation dialogs before deleting, and toast messages for success and errors.
- The admin bundle is **lazy-loaded** so it never slows down the public site.

---

## 6. Supabase

Create SQL migrations in `/supabase/migrations` for these tables:

`event_settings`, `speakers`, `agenda_days`, `sessions` (links to speakers), `partners`, `gallery_photos`, `faqs`, `partnership_packages`, `registrations`, `hackathon_applications`, `partner_inquiries`, `profiles`.

Every content table has `id`, `sort_order`, `is_published`, `created_at` and `updated_at`.

**Storage buckets:** `speakers`, `partners`, `gallery`, `site` (all public read).

**Row Level Security is mandatory on every table:**
- Public (anon) users can **read only published** content.
- Anon users can **insert only** into `registrations`, `hackathon_applications` and `partner_inquiries`, and can never read them back.
- Only authenticated users with the `admin`/`editor` role can write content and read submissions.
- Storage: public read; upload and delete for admin/editor only.

Use **only the anon key** in the frontend. The service-role key must never appear in the code or the build. Add a simple spam check to the forms (a honeypot field plus validation), and include a `seed.sql` file with the placeholder data.

---

## 7. Placeholder content

- Write realistic placeholder text: about 8 speakers, 2 agenda days with about 8 sessions each, about 12 partners across tiers, 3 partnership packages, and 6 FAQs.
- **Photos:** use free images from Unsplash (youth conference, students, panel discussion, hackathon, networking). For a quick start, `https://picsum.photos/seed/<name>/1200/800` is also fine.
- **Partner logos:** generate simple placeholder SVG logos with fake company names. Do not use real brands.
- Everything must be replaceable from the admin panel, with no hard-coded content in components.

---

## 8. Performance requirements

Target **Lighthouse 90+** in Performance, Accessibility, Best Practices and SEO on mobile.

- Route-based **code splitting**. The public JS bundle should be under about 200 KB gzipped on initial load.
- Images: WebP, `loading="lazy"` and `decoding="async"` everywhere except the hero, explicit `width`/`height` (no layout shift), `srcset` with responsive sizes, and use of Supabase image transformations where available.
- The hero image is preloaded and served at an appropriate size. Self-hosted fonts are preloaded.
- TanStack Query caching (`staleTime` about 5 minutes for public content). Show skeleton loaders instead of spinners.
- Do not add heavy UI libraries or animation libraries without a reason. Minimise third-party scripts.
- Long-term caching for hashed assets and no caching for `index.html` (set in `.htaccess`).
- Core Web Vitals targets: LCP under 2.5s, CLS under 0.1, INP under 200ms.

---

## 9. UI/UX and accessibility

- **Mobile-first.** Test at 360px, 768px, 1024px and 1440px.
- **WCAG 2.1 AA:** sufficient contrast (white text on `#7552CC` passes for large/bold text; check small text), visible focus styles, semantic HTML, alt text on all images (an alt field in the admin uploads), keyboard-accessible modals and menus, and labels on all inputs.
- Forms show inline validation, clear error messages, a disabled/loading state while submitting, and a friendly success state.
- Empty states (e.g. "Speakers will be announced soon") whenever a list has no published items.
- **SEO:** a unique title and meta description per page (react-helmet-async), Open Graph image and tags, `sitemap.xml`, `robots.txt` (disallow `/admin`), and Event schema JSON-LD on the home page.
- Cookie-free analytics, or none for now.

---

## 10. CI/CD pipeline (GitHub Actions → cPanel)

Create `.github/workflows/deploy.yml`:

- **Trigger:** every push to `main` (production) plus manual `workflow_dispatch`. Optionally, pushes to `dev` deploy to a staging subdomain.
- **Steps:** checkout → Node 20 with npm cache → `npm ci` → `npm run lint` → `npm run typecheck` → `npm run build` → deploy `dist/` over **FTPS** using `SamKirkland/FTP-Deploy-Action` (it uploads only changed files).
- If lint, type check or build fails, **nothing is deployed**.
- **Secrets** in GitHub (never in code): `FTP_SERVER`, `FTP_USERNAME`, `FTP_PASSWORD`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
- The FTP user is created in cPanel and **restricted to the forum's subdomain folder only**.
- Include a `.htaccess` file in `public/` that does the following:
  - Redirects all routes to `index.html` (SPA routing)
  - Forces HTTPS
  - Enables gzip/brotli compression
  - Sets caching headers (1 year for `/assets/*`, no-cache for `index.html`)
  - Adds basic security headers

---

## 11. Project structure

```
src/
  app/            router, providers, layout
  pages/          Home, Speakers, Agenda, Partners, Hackathon, PartnerWithUs, NotFound
  admin/          lazy-loaded admin pages and components
  components/     shared UI (Button, Card, SectionHeading, ...)
  features/       data hooks per domain (useSpeakers, useAgenda, ...)
  lib/            supabase client, image utils, validators
  styles/         tokens.css, global styles
public/
  brand/          youthspeak-logo.png, favicon, og-image
  .htaccess
supabase/
  migrations/, seed.sql
.github/workflows/deploy.yml
```

---

## 12. Deliverables

1. The complete, working source code, as described above.
2. Supabase migrations, RLS policies, storage bucket setup, and seed data.
3. The GitHub Actions workflow and the `.htaccess` file.
4. A `.env.example` file listing all required variables.
5. **README.md** with these sections:
   - Local setup
   - Supabase setup (step by step)
   - How to create the cPanel FTP user and the GitHub secrets
   - How deployment works
6. **ADMIN-GUIDE.md**: a short, non-technical guide for volunteers explaining how to log in, add a partner logo, change the agenda, upload photos and export registrations.

## 13. Done when

- [ ] All six public pages work on mobile and desktop, each with a clear primary CTA.
- [ ] The design follows the reference layout with YouthSpeak purple and the logo applied consistently.
- [ ] An admin can log in, add a partner with a logo, edit a session, and upload photos, and the changes appear on the live site **without a redeploy**.
- [ ] Forms save to Supabase, and anonymous users cannot read submissions.
- [ ] Pushing to `main` automatically builds and deploys to cPanel; a failing build does not deploy.
- [ ] Refreshing any route (e.g. `/agenda`) works on cPanel.
- [ ] Lighthouse mobile scores are 90+ in all four categories.
