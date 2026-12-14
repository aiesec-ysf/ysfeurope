# Test checklist

Go through this after the first cPanel deploy, and after larger changes. Replace
`forum.example.org` with the site's address. Most HTTP checks also run automatically at the end
of every cPanel deploy (the "Check the live site" step).

## Addresses and HTTP

- [ ] `http://forum.example.org` redirects to `https://forum.example.org/` (301).
- [ ] `www.forum.example.org`, if it exists, redirects to `https://forum.example.org/`.
- [ ] `/`, `/speakers`, `/agenda`, `/partners`, `/hackathon`, `/partner-with-us`, `/register`,
      `/privacy` and `/cookies` answer 200 and show their page, also after a refresh.
- [ ] `/speakers/` redirects to `/speakers`; `/hackathon/apply` to `/register`.
- [ ] An unknown address (`/nope`, `/speakers/nope`) shows "page not found" with status 404.
- [ ] `/admin` and `/admin/registrations` open the admin, with the header
      `X-Robots-Tag: noindex, nofollow`.
- [ ] `/.htaccess` is refused (403).
- [ ] `robots.txt` and `sitemap.xml` name the right address.
- [ ] `curl -sI https://forum.example.org/` shows `Content-Security-Policy`,
      `Strict-Transport-Security`, `X-Content-Type-Options`, `Referrer-Policy`,
      `X-Frame-Options` and `Permissions-Policy`.
- [ ] A file under `/assets/` has `Cache-Control: public, max-age=31536000, immutable`; a page
      has `Cache-Control: no-cache`; both come compressed (`Content-Encoding: gzip`).
- [ ] The browser console shows no Content-Security-Policy errors on Home, Register and in the
      admin.

## The site

- [ ] Home: hero photo, countdown, sections, partner logos, gallery.
- [ ] Cookie banner: "Reject all" sends no `track` request (browser's network tab); after
      "Accept all", the visit appears in Admin → Analytics → "On the site now".
- [ ] Register: the form validates; a test registration appears in Admin → Registrations within
      seconds (delete it afterwards).
- [ ] Partner with us: a test inquiry appears in Admin → Partnership inquiries (delete it).
- [ ] Live updates: change a text in the admin; an open page shows it within a few seconds,
      without reloading.
- [ ] Link previews: paste `https://forum.example.org/speakers` in a chat app (or a preview
      checker such as opengraph.xyz): its own title, description and image.
- [ ] Phone (360 px wide) and computer: nothing scrolls sideways.

## The admin

- [ ] Sign in with an email link: the link opens the new address (SETUP.md, step 4).
- [ ] Pages: the preview shows the site; typing shows in the preview at once; clicking a part of
      the preview opens its fields.
- [ ] Save a harmless change ("Saved · live"), then undo it in the Activity log.
- [ ] Registrations: filters, the panel of one person, CSV and Excel exports.
- [ ] Media library, Settings and Analytics open without errors.

## Database

- [ ] `npm run test:rls`: all access checks pass.

## Lighthouse

Mobile, Lighthouse 12 with its default slow-4G simulation. Run it in Chrome (DevTools →
Lighthouse → Mobile) or with `npx lighthouse https://forum.example.org/ --view`.

Measured on 2026-12-07, two runs each. "Before" is the live site on GitHub Pages (the `main`
branch, before the admin work); "after" is the `admin-panel` branch (phases 1 to 4) built for
cPanel and served locally with the same rules (`npm run serve:dist`).

| Page     | Version | Performance | Accessibility | Best practices | SEO | LCP       | Blocking time | Layout shift |
| -------- | ------- | ----------- | ------------- | -------------- | --- | --------- | ------------- | ------------ |
| Home     | Before  | 39–41       | 100           | 100            | 100 | 4.5–4.6 s | 970–1,070 ms  | 0.43         |
| Speakers | Before  | —           | —             | —              | —   | —         | —             | —            |
| Home     | After   | 68–79       | 100           | 100            | 100 | 3.5–4.2 s | 320–520 ms    | 0            |
| Speakers | After   | 79          | 100           | 100            | 100 | 3.8–4.0 s | 240–260 ms    | 0            |
| Agenda   | After   | 66–78       | 100           | 100            | 100 | 3.8–4.4 s | 330–600 ms    | 0            |
| Home     | cPanel  |             |               |                |     |           |               |              |
| Speakers | cPanel  |             |               |                |     |           |               |              |

- **Speakers before:** Lighthouse refuses to test it: GitHub Pages answers every inner page with
  status 404 (it served them from `404.html`). Each page now has its own file and answers 200.
- **What improved:** Home no longer jumps while it loads (layout shift 0.43 → 0); the main
  thread is blocked about a third as long; each hero photo starts downloading at once
  (preloaded in the page's HTML), which took 0.8 s off the Speakers page in the first run. A
  colour contrast on the Agenda's day tabs was fixed (accessibility 97 → 100).
- **What still limits Performance:** the pages are drawn by JavaScript, so the hero appears
  only once the app has run (about 2 s of the LCP on Lighthouse's simulated slow phone). Going
  further means rendering each page's markup at build time (server-side rendering), a larger
  change for later.
- Scores move by about ±10 between runs on the same computer. On the live cPanel site, take the
  middle of three runs and fill in the last two rows.
