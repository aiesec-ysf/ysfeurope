# Deployment

The site is hosted on **GitHub Pages** (chosen on 2026-11-30, instead of cPanel for now).

- Repository: `aiesec-ysf/ysfeurope` (public), branch `main`
- Live site: https://aiesec-ysf.github.io/ysfeurope/

## What deploys, and when

**Content** (speakers, agenda, partners, texts, images, settings) lives in Supabase and is read
by the browser at runtime: a change made in the admin panel or the database is live straight
away, without a deploy.

**Code** is deployed by `.github/workflows/pages.yml` on every push to `main` (or by hand:
Actions → Deploy to GitHub Pages → Run workflow).

| Job      | Steps                                                                                                                                                                                         |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `build`  | Check that both Supabase secrets are set → Node from `.nvmrc` → `npm ci` → `npm run lint` → `npm run typecheck` → `npm run build` → copy `dist/index.html` to `dist/404.html` → upload `dist` |
| `deploy` | Publish the uploaded files to Pages (environment `github-pages`)                                                                                                                              |

If any step of `build` fails, `deploy` never starts and the live site stays as it was. Only one
deploy runs at a time; a newer push waits for the current one.

## Settings and secrets

One-time setup, already done:

- Settings → Pages → Build and deployment → Source: **GitHub Actions**.
- Settings → Secrets and variables → Actions, two repository secrets:
  - `VITE_SUPABASE_URL`: the Supabase project URL.
  - `VITE_SUPABASE_ANON_KEY`: the publishable (anon) key. Never the service-role key.

The anon key ends up in the public JavaScript by design; Row Level Security is what protects the
data (see [DATABASE.md](DATABASE.md)).

The workflow also sets, without secrets:

- `BASE_PATH=/<repository>/`: Pages serves a project site under `/ysfeurope/`. Vite uses it as
  `base`; the router's `basename` and the logo and font URLs follow it.
- `VITE_SITE_URL=https://<owner>.github.io/<repository>`: the canonical site address.

## Links to inner pages

Pages has no URL rewrites. Opening or refreshing `/ysfeurope/speakers` gets `404.html`, which is
a copy of the app, so visitors see the right page, but the HTTP status is 404. Crawlers may
therefore skip inner pages until Phase 6 prerenders one HTML file per route.

## Releasing a change

1. Locally: `npm run lint`, `npm run typecheck`, `npm run build` and, after database changes,
   `npm run test:rls`.
2. Commit and push to `main`.
3. Follow the run under the repository's Actions tab (about two minutes), then check the live
   site.

To try the production build with the Pages base path locally, use PowerShell (Git Bash rewrites
`/ysfeurope/` into a Windows path):

```powershell
$env:BASE_PATH = '/ysfeurope/'; npm run build; npx vite preview --base /ysfeurope/
```

## Moving to cPanel later

The original plan deployed over FTPS to a subdomain, with an `.htaccess` that serves each
prerendered page and a real 404 (see [PLAN.md](PLAN.md), items 9 and 16). It would need the
`FTP_SERVER`, `FTP_USERNAME` and `FTP_PASSWORD` secrets, with an FTP user restricted to the
subdomain's folder.
