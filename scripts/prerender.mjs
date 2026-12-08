#!/usr/bin/env node
/**
 * Runs after every build (npm "postbuild"). Writes into dist/:
 *
 *   - one HTML file per public page (speakers.html, agenda.html…), each with that page's title,
 *     description, canonical address and link-preview tags, so search engines and chat apps
 *     that run no JavaScript see them, and every page answers with a real 200;
 *   - 404.html (the app, marked noindex) and admin.html (the admin's shell, noindex);
 *   - robots.txt and sitemap.xml (when VITE_SITE_URL is set);
 *   - for cPanel (DEPLOY_TARGET=cpanel), the .htaccess: HTTPS, routing, a real 404, caching,
 *     compression and security headers. The Supabase address goes into its Content Security
 *     Policy from the environment, so it never has to be written in the repository.
 *
 * Titles and descriptions come from the content snapshot (what the admin set under Pages →
 * Search and link previews), then the site defaults, then src/content/seo.ts, like Seo.tsx
 * at runtime. The tags carry data-rh, so the app replaces them instead of adding duplicates.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PAGE_SEO, SITE_NAME } from '../src/content/seo.ts';

if (existsSync('.env.local')) process.loadEnvFile('.env.local');

const dist = new URL('../dist/', import.meta.url);
const trim = (value) => (value ?? '').trim().replace(/\/+$/, '');
const siteUrl = trim(process.env.VITE_SITE_URL);
const supabaseUrl = trim(process.env.VITE_SUPABASE_URL);
const staging = process.env.VITE_APP_ENV === 'staging';
const target = process.env.DEPLOY_TARGET ?? '';

const snapshot = JSON.parse(
  readFileSync(new URL('../src/content/snapshot.json', import.meta.url), 'utf8'),
);
const settings = snapshot.settings ?? {};
const siteName = settings.site_name || SITE_NAME;
const template = readFileSync(new URL('index.html', dist), 'utf8');

const escape = (value) =>
  String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const tag = (html) => html.replace(/^<(meta|link) /, '<$1 data-rh="true" ');
const meta = (attribute, key, content) =>
  content ? tag(`<meta ${attribute}="${key}" content="${escape(content)}" />`) : '';
const snake = (page) => page.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
const textKey = (page) => `seo.${snake(page)}`;
// As src/lib/images.ts builds them (imageUrl, srcSetFor), so the browser reuses the download.
const fileUrl = (bucket, path, width) =>
  `${supabaseUrl}/storage/v1/object/public/${bucket}/${path
    .split('/')
    .map(encodeURIComponent)
    .join('/')}-${width}.webp`;
const imageUrl = (image) => fileUrl(image.bucket, image.path, Math.max(...image.widths));
const srcSet = (bucket, path, widths) =>
  [...widths]
    .sort((a, b) => a - b)
    .map((width) => `${fileUrl(bucket, path, width)} ${width}w`)
    .join(', ');
const pageUrl = (path) => (siteUrl ? `${siteUrl}${path === '/' ? '/' : path}` : '');

const preload = (images, sizes, media = '') =>
  `<link rel="preload" as="image" fetchpriority="high"${media ? ` media="${media}"` : ''} imagesrcset="${escape(images)}" imagesizes="${escape(sizes)}" />`;

/**
 * The hero photo is the largest thing on screen (it decides when the page looks loaded): the
 * browser starts downloading it at once instead of after the app has run. Same sources and
 * sizes as HomeHero (HERO_IMAGE in src/lib/images.ts) and PageHero, or it would load twice.
 */
function heroPreloads(page) {
  if (!supabaseUrl) return [];
  if (page === 'home') {
    return [
      preload(
        srcSet('site', 'hero/portrait', [600, 900]),
        '(max-aspect-ratio: 9/16) 56.25vh, 100vw',
        '(orientation: portrait)',
      ),
      preload(
        srcSet('site', 'hero/landscape', [960, 1600]),
        '(max-aspect-ratio: 8/5) 160vh, 100vw',
        '(orientation: landscape)',
      ),
    ];
  }
  const hero = snapshot.texts?.[`${snake(page)}.hero`];
  return hero?.image
    ? [preload(srcSet(hero.image.bucket, hero.image.path, hero.image.widths), '100vw')]
    : [];
}

/** The head tags of one page, as Seo.tsx renders them. */
function headFor(page, { noindex = false } = {}) {
  const defaults = PAGE_SEO[page];
  const text = snapshot.texts?.[textKey(page)] ?? {};
  const pageTitle = text.title || defaults.title;
  const title = pageTitle ? `${pageTitle} · ${siteName}` : siteName;
  const description = text.body || settings.seo_description || defaults.description;
  const url = page === 'notFound' ? '' : pageUrl(defaults.path);
  const image = text.image ?? settings.og_image ?? null;
  const ogImage =
    image && supabaseUrl ? imageUrl(image) : siteUrl ? `${siteUrl}/brand/og-image.jpg` : '';
  const hidden = noindex || staging;
  return {
    title,
    tags: [
      meta('name', 'description', description),
      url && !hidden ? tag(`<link rel="canonical" href="${escape(url)}" />`) : '',
      hidden ? meta('name', 'robots', 'noindex, nofollow') : '',
      meta('property', 'og:type', 'website'),
      meta('property', 'og:site_name', siteName),
      meta('property', 'og:title', title),
      meta('property', 'og:description', description),
      meta('property', 'og:url', url),
      meta('property', 'og:image', ogImage),
      image ? '' : meta('property', 'og:image:width', '1200'),
      image ? '' : meta('property', 'og:image:height', '630'),
      meta('property', 'og:image:alt', image?.alt ?? ''),
      meta('name', 'twitter:card', 'summary_large_image'),
      ...(page === 'notFound' ? [] : heroPreloads(page)),
    ].filter(Boolean),
  };
}

/**
 * The built index.html with another title and head tags. The tags go between markers, so
 * running this script again on the same build replaces them instead of adding more.
 * (Replacements are functions: a "$" in a title must stay a "$".)
 */
function render({ title, tags }) {
  const block = `<!-- page head -->\n    ${tags.join('\n    ')}\n    <!-- /page head -->`;
  const html = template.replace(
    /<title>[\s\S]*?<\/title>/,
    () => `<title>${escape(title)}</title>`,
  );
  const previous = /<!-- page head -->[\s\S]*?<!-- \/page head -->/;
  if (previous.test(html)) return html.replace(previous, () => block);
  const description = /<meta\s+name="description"[\s\S]*?\/?>/;
  if (!description.test(html)) throw new Error('index.html has no description tag to replace');
  return html.replace(description, () => block);
}

const written = [];
const write = (name, content) => {
  writeFileSync(new URL(name, dist), content);
  written.push(name);
};

// Public pages: index.html for Home, <path>.html for the others (served at /<path>).
const pages = Object.keys(PAGE_SEO).filter((page) => page !== 'notFound');
for (const page of pages) {
  const path = PAGE_SEO[page].path;
  write(path === '/' ? 'index.html' : `${path.slice(1)}.html`, render(headFor(page)));
}
write('404.html', render(headFor('notFound', { noindex: true })));
write(
  'admin.html',
  render({ title: `Admin · ${siteName}`, tags: [meta('name', 'robots', 'noindex, nofollow')] }),
);

// Search engines: everything but the admin; staging builds are not indexed at all.
write(
  'robots.txt',
  [
    'User-agent: *',
    staging ? 'Disallow: /' : 'Disallow: /admin',
    ...(siteUrl && !staging ? ['', `Sitemap: ${siteUrl}/sitemap.xml`] : []),
    '',
  ].join('\n'),
);
if (siteUrl && !staging) {
  const today = new Date().toISOString().slice(0, 10);
  const urls = pages
    .map(
      (page) =>
        `  <url><loc>${escape(pageUrl(PAGE_SEO[page].path))}</loc><lastmod>${today}</lastmod></url>`,
    )
    .join('\n');
  write(
    'sitemap.xml',
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
  );
}

if (target === 'cpanel') write('.htaccess', htaccess());

console.log(`prerender: wrote ${written.join(', ')}`);

// Last guard: a secret Supabase key must never reach the public files. Libraries mention the
// prefix "sb_secret_", so only a real key fails the build: such a prefix followed by a token,
// or a legacy key (a JWT) whose content says "service_role".
const leaks = [];
const root = fileURLToPath(dist);
for (const name of readdirSync(root, { recursive: true })) {
  if (!/\.(js|html|json|txt|xml|css)$/.test(name)) continue;
  const text = readFileSync(root + name, 'utf8');
  if (/sb_secret_[A-Za-z0-9_-]{16,}/.test(text)) leaks.push(name);
  for (const [, payload] of text.matchAll(/eyJ[\w-]{8,}\.(eyJ[\w-]{8,})\.[\w-]{8,}/g)) {
    try {
      if (JSON.parse(Buffer.from(payload, 'base64url').toString()).role === 'service_role')
        leaks.push(name);
    } catch {
      // Not a key.
    }
  }
}
if (leaks.length) {
  console.error(
    `prerender: a secret key is in ${[...new Set(leaks)].join(', ')}. Remove it from the VITE_ variables.`,
  );
  process.exit(1);
}

/** Apache rules for cPanel (see docs/SETUP.md). */
function htaccess() {
  const supabase = supabaseUrl ? new URL(supabaseUrl) : null;
  const host = siteUrl ? new URL(siteUrl).host : '';
  const csp = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob:${supabase ? ` ${supabase.origin}` : ''}`,
    "font-src 'self'",
    `connect-src 'self'${supabase ? ` ${supabase.origin} wss://${supabase.host}` : ''}`,
    "frame-src 'self'",
    "frame-ancestors 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    'upgrade-insecure-requests',
  ].join('; ');
  const routes = pages
    .map((page) => PAGE_SEO[page].path.slice(1))
    .filter(Boolean)
    .join('|');

  return `# Generated by scripts/prerender.mjs at each build: change the script, not this file.
# Needs Apache 2.4 with mod_rewrite and mod_headers (standard on cPanel).

Options -Indexes -MultiViews
DirectoryIndex index.html
AddDefaultCharset utf-8
ErrorDocument 404 /404.html

<IfModule mod_mime.c>
  AddType application/manifest+json .webmanifest
  AddType image/webp .webp
  AddType font/woff2 .woff2
</IfModule>

<IfModule mod_rewrite.c>
  RewriteEngine On

  # HTTPS only.
  RewriteCond %{HTTPS} !=on
  RewriteCond %{HTTP:X-Forwarded-Proto} !=https
  RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [R=301,L]
${
  host
    ? `
  # One address: any other host name (e.g. www.) goes to ${host}.
  RewriteCond %{HTTP_HOST} !^${host.replace(/\./g, '\\.')}$ [NC]
  RewriteRule ^ https://${host}%{REQUEST_URI} [R=301,L]
`
    : ''
}
  # Hidden files stay private (except .well-known, used to renew the certificate).
  RewriteRule (^|/)\\.(?!well-known/) - [F]

  # Old address of the hackathon form.
  RewriteRule ^hackathon/apply/?$ /register [R=301,L]

  # /speakers/ → /speakers (one address per page).
  RewriteRule ^(${routes}|admin)/$ /$1 [R=301,L]

  # Each page is its own file: /speakers → speakers.html.
  RewriteRule ^(${routes}|admin)$ $1.html [L]

  # Every admin address gets the admin's shell; the app shows the screen.
  RewriteRule ^admin/ admin.html [L]

  # Anything else that is not a file is a real 404 (ErrorDocument above).
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule ^ - [R=404,L]
</IfModule>

<IfModule mod_headers.c>
  Header always set Strict-Transport-Security "max-age=15552000" "expr=%{HTTPS} == 'on'"
  Header always set X-Content-Type-Options "nosniff"
  Header always set Referrer-Policy "strict-origin-when-cross-origin"
  Header always set X-Frame-Options "SAMEORIGIN"
  Header always set Cross-Origin-Opener-Policy "same-origin"
  Header always set Permissions-Policy "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()"
  Header always set Content-Security-Policy "${csp}"

  # Pages are checked on every visit; hashed files (/assets) never change, so they are kept a year.
  <FilesMatch "\\.html$">
    Header set Cache-Control "no-cache"
  </FilesMatch>
  <If "%{REQUEST_URI} =~ m#^/assets/#">
    Header set Cache-Control "public, max-age=31536000, immutable"
  </If>
  <If "%{REQUEST_URI} =~ m#^/brand/|^/favicon#">
    Header set Cache-Control "public, max-age=604800"
  </If>
  <FilesMatch "^(robots\\.txt|sitemap\\.xml)$">
    Header set Cache-Control "public, max-age=3600"
  </FilesMatch>
  <If "%{REQUEST_URI} =~ m#^/admin#">
    Header always set X-Robots-Tag "noindex, nofollow"
  </If>
</IfModule>

<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/css text/plain text/xml application/xml application/javascript text/javascript application/json application/manifest+json image/svg+xml
</IfModule>
`;
}
