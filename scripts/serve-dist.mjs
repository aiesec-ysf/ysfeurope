#!/usr/bin/env node
/**
 * Serves dist/ the way the cPanel server does, to check a cPanel build before deploying it
 * (in the browser or with Lighthouse): the routes of the .htaccess (a file per page, the
 * admin's shell, a real 404), its headers (security, caching) and compression.
 *
 *   PowerShell:  $env:DEPLOY_TARGET='cpanel'; npm run build; npm run serve:dist
 *
 * Then open http://localhost:4180. HSTS and the HTTPS redirect are left out (plain http).
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const port = Number(process.env.PORT ?? 4180);
const htaccessFile = join(root, '.htaccess');
if (!existsSync(htaccessFile)) {
  console.error('dist/.htaccess is missing: build with DEPLOY_TARGET=cpanel first.');
  process.exit(1);
}
const htaccess = readFileSync(htaccessFile, 'utf8');

// The headers every response gets, read from the .htaccess. Plain http here: HSTS (it needs
// HTTPS) is left out, and so is the policy's upgrade to https, which would break redirects.
const always = [...htaccess.matchAll(/^ {2}Header always set ([\w-]+) "([^"]*)"$/gm)].map(
  ([, name, value]) => [name, value.replace('; upgrade-insecure-requests', '')],
);
const routes = new RegExp(
  `^(${/RewriteRule \^\(([^)]+)\)\$ \$1\.html/.exec(htaccess)?.[1] ?? 'admin'})$`,
);

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
};
const COMPRESS = /^(text\/|application\/(json|xml|manifest)|image\/svg)/;

function cacheFor(path, file) {
  if (file.endsWith('.html')) return 'no-cache';
  if (path.startsWith('/assets/')) return 'public, max-age=31536000, immutable';
  if (path.startsWith('/brand/') || path.startsWith('/favicon')) return 'public, max-age=604800';
  if (/^\/(robots\.txt|sitemap\.xml)$/.test(path)) return 'public, max-age=3600';
  return null;
}

createServer((request, response) => {
  const url = new URL(request.url ?? '/', 'http://localhost');
  const path = decodeURIComponent(url.pathname);
  const send = (status, headers, body) => {
    response.writeHead(status, Object.fromEntries([...always, ...Object.entries(headers)]));
    response.end(body);
  };
  const redirect = (to) => send(301, { Location: `${to}${url.search}` }, '');

  if (/(^|\/)\.(?!well-known\/)/.test(path))
    return send(403, { 'Content-Type': 'text/plain' }, 'Forbidden');
  if (/^\/hackathon\/apply\/?$/.test(path)) return redirect('/register');
  const name = path.slice(1).replace(/\/$/, '');
  if (path.endsWith('/') && routes.test(name)) return redirect(`/${name}`);

  let file =
    path === '/'
      ? 'index.html'
      : routes.test(name)
        ? `${name}.html`
        : path.startsWith('/admin/')
          ? 'admin.html'
          : path.slice(1);
  let status = 200;
  const full = normalize(join(root, file));
  if (
    !full.startsWith(root.replace(/[\\/]$/, '') + sep) ||
    !existsSync(full) ||
    !statSync(full).isFile()
  ) {
    file = '404.html';
    status = 404;
  }
  const type = TYPES[extname(file)] ?? 'application/octet-stream';
  let body = readFileSync(join(root, file));
  const headers = { 'Content-Type': type, Vary: 'Accept-Encoding' };
  const cache = cacheFor(path, file);
  if (cache) headers['Cache-Control'] = cache;
  if (path.startsWith('/admin')) headers['X-Robots-Tag'] = 'noindex, nofollow';
  if (COMPRESS.test(type) && /\bgzip\b/.test(String(request.headers['accept-encoding']))) {
    body = gzipSync(body);
    headers['Content-Encoding'] = 'gzip';
  }
  send(status, headers, body);
}).listen(port, () => console.log(`Serving dist/ like cPanel at http://localhost:${port}`));
