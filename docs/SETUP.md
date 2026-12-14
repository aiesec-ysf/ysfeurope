# Setting up the cPanel hosting

The site runs on any cPanel hosting with Apache (the usual case). GitHub builds it and uploads
it over FTPS on every push to `main`; nothing is built or installed on the server. The content,
registrations and sign-in stay in Supabase, so moving hosts changes none of them.

Allow about an hour. Replace `forum.example.org` below with the site's real address.

## What you need

- A cPanel account for the domain.
- Admin rights on the GitHub repository `aiesec-ysf/ysfeurope`.
- Access to the Supabase project's dashboard.

## 1. The address (cPanel → Domains)

1. **Domains → Create a New Domain**: `forum.example.org`. Untick "Share document root"; note
   the document root cPanel proposes (e.g. `forum.example.org`, a folder in your home folder).
2. **DNS**: if the domain's DNS is managed elsewhere, add an `A` record for the subdomain that
   points to the server's IP address (cPanel → Server Information → Shared IP Address).
3. **HTTPS**: SSL/TLS Status → select the subdomain → Run AutoSSL. Wait until it shows a valid
   certificate. The site sends every visitor to HTTPS, so HTTPS must work before the first
   deploy.

## 2. The FTP account (cPanel → Files → FTP Accounts)

1. **Log in**: e.g. `deploy`, which becomes `deploy@forum.example.org`. Use a long random
   password from a password manager.
2. **Directory**: the subdomain's document root from step 1 (e.g. `forum.example.org`). The
   account can then only see and change that folder; the rest of the hosting stays out of
   reach, even if the password leaked.
3. **Server name**: "Configure FTP Client" next to the account shows the FTP server
   (`ftp.forum.example.org` or similar). If the first upload fails with a certificate error,
   use the server's own host name instead (cPanel → Server Information → Hostname): that is
   the name on its certificate.

The upload requires encryption (explicit FTPS on port 21), which cPanel's FTP server offers
by default. Plain FTP is never used.

## 3. GitHub (Settings → Secrets and variables → Actions)

**Secrets** (hidden once saved):

| Name                                          | Value                                                  |
| --------------------------------------------- | ------------------------------------------------------ |
| `FTP_SERVER`                                  | the server name from step 2                            |
| `FTP_USERNAME`                                | the full account name, e.g. `deploy@forum.example.org` |
| `FTP_PASSWORD`                                | its password                                           |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | already set (GitHub Pages uses them): nothing to do    |

**Variables** (the Variables tab):

| Name             | Value                                                                      |
| ---------------- | -------------------------------------------------------------------------- |
| `SITE_URL`       | `https://forum.example.org`: with https, without a slash at the end        |
| `CPANEL_DEPLOY`  | `true`: switches the cPanel deploy on                                      |
| `FTP_SERVER_DIR` | only if the FTP account starts above the site's folder: that folder's name |

The Supabase service-role (secret) key never goes into GitHub or into a `VITE_` variable: the
build checks this and uploads nothing if one turns up.

## 4. Supabase (Authentication → URL Configuration)

- **Site URL**: `https://forum.example.org/admin`
- **Redirect URLs**: add `https://forum.example.org/**`. Keep `http://localhost:5173/**` and
  `http://localhost:4173/**` for local work; remove the GitHub Pages address once Pages is
  switched off (step 6).

Without this, sign-in emails keep linking to the old address.

**Invitations by email:** Supabase's built-in email only reaches members of the Supabase
organisation, a few emails per hour. To invite other team members, set up your own SMTP in
Authentication → Emails → SMTP Settings: the domain's own mailbox (cPanel → Email Accounts →
Connect Devices shows the SMTP server, port 465) or a service such as Resend.

## 5. The first deploy

1. GitHub → **Actions → Deploy to cPanel → Run workflow** (branch `main`). It takes 2 to 3
   minutes.
2. Its last step checks the live site: the pages, a real 404 for an unknown address, the
   redirect from `/speakers/` to `/speakers`, and the security headers. Green means the site
   answers as it should.
3. Go through [TESTING.md](TESTING.md).

From then on every push to `main` deploys to cPanel (and to GitHub Pages, until step 6).

## 6. Switching GitHub Pages off (once cPanel is live)

1. Actions → **Deploy to GitHub Pages** → ⋯ → Disable workflow.
2. Settings → Pages → Unpublish site.
3. Supabase Redirect URLs: remove the GitHub Pages address.

## Rolling back

Actions → Deploy to cPanel → open an earlier green run → **Re-run all jobs**. It builds and
uploads that version again. The content is unaffected: it lives in Supabase, not in the files.

## What is uploaded

- `index.html`, `speakers.html`, `agenda.html`…: one file per page, each with its own title,
  description and link preview; `404.html`; `admin.html` (the admin's shell).
- `assets/`: the code, styles and fonts, with a fingerprint in each name (cached for a year).
- `brand/`, `favicon.ico`, `robots.txt`, `sitemap.xml`.
- `.htaccess`, made at each build by `scripts/prerender.mjs`: HTTPS only; one address per page
  (other host names such as `www.` and a trailing slash redirect); the admin's shell for every
  `/admin` address; a real 404 for anything else; caching; compression; security headers,
  including a Content Security Policy that allows only the site itself and the Supabase
  project.

The upload removes files of earlier builds, but never `.well-known` (certificate renewal),
`cgi-bin` or the server's `error_log`. New files go up before the pages that use them, so a
visitor never gets a half-updated page.

## Troubleshooting

| What happens                                                          | Why, and what to do                                                                                                                                                                     |
| --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "Login incorrect" in the upload step                                  | `FTP_USERNAME` is the full name with `@forum.example.org`; check the password.                                                                                                          |
| "Certificate verification" / "not trusted" errors                     | Use the server's host name as `FTP_SERVER` (step 2).                                                                                                                                    |
| "500 Internal Server Error" after a deploy                            | The host does not allow a rule of the `.htaccess`. cPanel → Metrics → Errors names it. Usually `Options`: ask the provider to allow it, or remove that line in `scripts/prerender.mjs`. |
| `/speakers` gives 404 but `/` works                                   | mod_rewrite is off: ask the provider to turn it on.                                                                                                                                     |
| The site jumps to another address                                     | `SITE_URL` must be the address visitors use: every other host name redirects to it.                                                                                                     |
| Something is blocked in the browser console (Content-Security-Policy) | An outside service was added (a video, a map, a font): add its address to the policy in `scripts/prerender.mjs`.                                                                        |
| Sign-in links open the old address                                    | Step 4.                                                                                                                                                                                 |

To check a cPanel build before deploying it, build it and serve it locally with the same rules
(routes, 404, headers, compression; only HTTPS is left out), then open
`http://localhost:4180`:

```powershell
$env:DEPLOY_TARGET='cpanel'; $env:VITE_SITE_URL='http://localhost:4180'; npm run build; npm run serve:dist
```
