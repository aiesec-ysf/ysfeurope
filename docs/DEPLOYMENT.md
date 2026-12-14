# Deployment

The site is hosted on **GitHub Pages** for now (since 2026-11-30). The move to **cPanel** is
ready: its workflow deploys over FTPS as soon as it is configured ([SETUP.md](SETUP.md)).

- Repository: `aiesec-ysf/ysfeurope` (public), branch `main`
- Live site: https://aiesec-ysf.github.io/ysfeurope/

## What deploys, and when

**Content** (speakers, agenda, partners, texts, images, settings) lives in Supabase and is read
by the browser at runtime: a change made in the admin panel or the database is live straight
away, without a deploy.

**Code** is deployed on every push to `main` (or by hand: Actions → the workflow → Run
workflow) by `.github/workflows/pages.yml` to GitHub Pages and, once the repository variable
`CPANEL_DEPLOY` is `true`, by `.github/workflows/deploy-cpanel.yml` to cPanel. Both build the
same way; every build also writes one HTML file per page, `404.html`, `admin.html`,
`robots.txt` and `sitemap.xml`, plus the `.htaccess` for cPanel (`scripts/prerender.mjs`).

**Pull requests** are checked by `.github/workflows/checks.yml`: formatting, lint, the type
check and the build, without secrets and without deploying anything. Merge only when it is
green.

| Job      | Steps                                                                                                                                             |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `build`  | Check that both Supabase secrets are set → Node from `.nvmrc` → `npm ci` → `npm run lint` → `npm run typecheck` → `npm run build` → upload `dist` |
| `deploy` | Publish the uploaded files to Pages (environment `github-pages`)                                                                                  |

If any step of `build` fails, `deploy` never starts and the live site stays as it was. Only one
deploy runs at a time; a newer push waits for the current one.

The cPanel workflow has one job: the same checks and build, a check that no secret key is in
the build, the FTPS upload (new files first, the pages next, files of earlier builds removed
last) and a check of the live site (pages, a real 404, the security headers). See
[SETUP.md](SETUP.md).

**Database changes and Edge Functions** are not part of this workflow: migrations are applied to
the Supabase project when they are written, and the two Edge Functions (`track`, `consent`) are
deployed to it directly, without JWT verification (see [DATABASE.md](DATABASE.md)). They are
already live; redeploy one only after changing its code.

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

Each page is its own file (`speakers.html`…) with its own title, description and link
preview, so opening or refreshing `/speakers` answers 200 on both hosts, and crawlers and chat
apps that run no JavaScript see the right tags. Anything else gets `404.html` (the app, which
shows "page not found") with status 404. On cPanel the `.htaccess` also serves every `/admin`
address from `admin.html`; on GitHub Pages admin addresses come from `404.html` and work the
same way, with status 404.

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

## cPanel

Step by step in [SETUP.md](SETUP.md): the subdomain and its certificate, an FTP account
limited to the site's folder, the `FTP_SERVER`, `FTP_USERNAME` and `FTP_PASSWORD` secrets, the
`SITE_URL` and `CPANEL_DEPLOY` variables, and the Supabase sign-in addresses. After the first
deploy, go through [TESTING.md](TESTING.md).
