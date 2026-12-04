#!/usr/bin/env node
/**
 * Uploads the placeholder images referenced by supabase/seed.sql to Supabase Storage.
 *
 *   npm run seed:images                      # uses the anon key (needs the temporary seed upload policy)
 *   npm run seed:images -- --admin you@x.org # signs in as an admin (asks for the password)
 *
 * Photos come from Unsplash (free licence); partner logos and the square logos of the speakers'
 * organisations are generated for fictional companies.
 * Every image is converted to the same WebP sizes the admin uploader produces.
 * Files that already exist are skipped, so the script is safe to re-run.
 *
 * The service-role key is never used: uploads go through the normal Storage policies.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import readline from 'node:readline';
import { createClient } from '@supabase/supabase-js';
import sharp from 'sharp';

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------
if (existsSync('.env.local')) process.loadEnvFile('.env.local');
const url = process.env.VITE_SUPABASE_URL;
const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
if (!url || !anonKey) {
  console.error(
    'Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY (copy .env.example to .env.local).',
  );
  process.exit(1);
}

const CACHE_DIR = '.seed-cache';
const YEAR = 31536000;

const unsplash = (id, params) => `https://images.unsplash.com/photo-${id}?${params}&q=85&fm=jpg`;
const photoSource = (id) => unsplash(id, 'w=1600&h=1067&fit=crop');
const portraitSource = (id) => unsplash(id, 'w=960&h=1200&fit=crop&crop=faces');

/** Sizes per image kind: [width, height] pairs (must match seed.sql and src/lib/images.ts). */
const SIZES = {
  photo: [
    [480, 320],
    [960, 640],
    [1600, 1067],
  ],
  portrait: [
    [480, 600],
    [960, 1200],
  ],
  logo: [
    [300, 100],
    [600, 200],
  ],
  mark: [
    [64, 64],
    [128, 128],
  ],
  heroLandscape: [
    [960, 600],
    [1600, 1000],
  ],
  heroPortrait: [
    [600, 1067],
    [900, 1600],
  ],
};

const HERO_SOURCE = unsplash('1587825140708-dfaf72ae4b04', 'w=2400');

const PHOTOS = [
  ['gallery-01', '1540575467063-178a50c2df87'],
  ['gallery-02', '1557734864-c78b6dfef1b1'],
  ['gallery-03', '1582192730841-2a682d7375f9'],
  ['gallery-04', '1775163560631-6ff15eb2fa1f'],
  ['gallery-05', '1756273343749-63f7d6ea0cda'],
  ['gallery-06', '1544531586-fde5298cdd40'],
  ['gallery-07', '1505373877841-8d25f7d46678'],
  ['gallery-08', '1545886082-e66c6b9e011a'],
  ['gallery-09', '1515169067868-5387ec356754'],
];

const PORTRAITS = [
  ['amara-okafor', '1611432579699-484f7990b127'],
  ['lucas-verbeke', '1500648767791-00dcc994a43e'],
  ['sofia-marchetti', '1494790108377-be9c29b29330'],
  ['yusuf-demir', '1507003211169-0a1dd7228f2d'],
  ['elise-janssens', '1627161683077-e34782c24d81'],
  ['mateo-alvarez', '1568602471122-7832951cc4c5'],
  ['hana-kobayashi', '1758600587839-56ba05596c69'],
  ['noah-dubois', '1705645930353-0e335311ef20'],
  ['jury-ines-laurent', '1573497019940-1c28c88b4f3e'],
  ['jury-david-mensah', '1560250097-0b93528c311a'],
  ['jury-klara-novak', '1580489944761-15a19d654956'],
];

const LOGOS = [
  ['verdant-grid', 'Verdant Grid Co.', '#1f8a5b', 'leaf'],
  ['brightwater-bank', 'Brightwater Bank', '#1d5fbf', 'wave'],
  ['kestrel-analytics', 'Kestrel Analytics', '#d9581f', 'triangle'],
  ['meridian-health', 'Meridian Health Group', '#138a8a', 'cross'],
  ['lumen-lark', 'Lumen & Lark', '#c08a12', 'sun'],
  ['fieldnote-studio', 'Fieldnote Studio', '#2f3640', 'note'],
  ['atlas-civic-lab', 'Atlas Civic Lab', '#3b4fd8', 'hexagon'],
  ['copperleaf', 'Copperleaf Consulting', '#a8571a', 'diamond'],
  ['halcyon-mobility', 'Halcyon Mobility', '#0f7fb3', 'rings'],
  ['open-harbour', 'Open Harbour Foundation', '#2a6f97', 'arch'],
  ['student-union-network', 'Student Union Network', '#c8364f', 'dots'],
  ['greenline', 'Greenline Collective', '#4c8a22', 'stripes'],
];

/**
 * Square logos of the speakers' organisations (shown next to the organisation's name). An
 * organisation that is also a partner gets the same mark as its partner logo.
 */
const ORGANISATION_MARKS = [
  ['generations-policy-lab', '#8b3f96', 'rings'],
  ['brightpath-labs', '#e0701f', 'chevron'],
  ['northfield-institute', '#24507a', 'columns'],
  ...['open-harbour', 'kestrel-analytics', 'meridian-health', 'lumen-lark', 'fieldnote-studio'].map(
    (key) => {
      const [, , color, shape] = LOGOS.find(([name]) => name === key);
      return [key, color, shape];
    },
  ),
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
async function download(sourceUrl) {
  mkdirSync(CACHE_DIR, { recursive: true });
  const file = join(CACHE_DIR, createHash('sha1').update(sourceUrl).digest('hex') + '.jpg');
  if (existsSync(file)) return readFileSync(file);
  const res = await fetch(sourceUrl, { headers: { 'User-Agent': 'ysf-seed-script' } });
  if (!res.ok) throw new Error(`Download failed (${res.status}): ${sourceUrl}`);
  const buffer = Buffer.from(await res.arrayBuffer());
  writeFileSync(file, buffer);
  return buffer;
}

const escapeXml = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function splitName(name) {
  if (name.length <= 12 || !name.includes(' ')) return [name];
  const words = name.split(' ');
  let best = [name];
  let bestDiff = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ');
    const b = words.slice(i).join(' ');
    const diff = Math.abs(a.length - b.length);
    if (diff < bestDiff) [best, bestDiff] = [[a, b], diff];
  }
  return best;
}

function mark(shape, color) {
  switch (shape) {
    case 'leaf':
      return `<path d="M20 100 C20 40 60 10 110 10 C110 70 80 110 20 110 Z" fill="${color}"/><path d="M28 102 L92 30" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`;
    case 'wave':
      return `<circle cx="60" cy="60" r="56" fill="${color}"/><path d="M14 70 Q37 50 60 70 T106 70" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round"/>`;
    case 'triangle':
      return `<path d="M60 8 L114 108 L6 108 Z" fill="${color}"/><path d="M60 50 L84 96 L36 96 Z" fill="#fff"/>`;
    case 'cross':
      return `<circle cx="60" cy="60" r="56" fill="${color}"/><path d="M48 26h24v22h22v24H72v22H48V72H26V48h22z" fill="#fff"/>`;
    case 'sun':
      return `<circle cx="60" cy="60" r="30" fill="${color}"/><circle cx="60" cy="60" r="52" fill="none" stroke="${color}" stroke-width="8" stroke-dasharray="14 10"/>`;
    case 'note':
      return `<rect x="8" y="8" width="104" height="104" rx="22" fill="${color}"/><path d="M34 44h52M34 62h52M34 80h32" stroke="#fff" stroke-width="8" stroke-linecap="round"/>`;
    case 'hexagon':
      return `<path d="M60 4 L110 32 L110 88 L60 116 L10 88 L10 32 Z" fill="${color}"/><circle cx="60" cy="60" r="18" fill="#fff"/>`;
    case 'diamond':
      return `<path d="M60 4 L116 60 L60 116 L4 60 Z" fill="${color}"/><path d="M60 34 L86 60 L60 86 L34 60 Z" fill="#fff" opacity="0.85"/>`;
    case 'rings':
      return `<circle cx="44" cy="60" r="36" fill="none" stroke="${color}" stroke-width="12"/><circle cx="78" cy="60" r="36" fill="none" stroke="${color}" stroke-width="12" opacity="0.6"/>`;
    case 'arch':
      return `<path d="M10 110 V62 A50 50 0 0 1 110 62 V110 H82 V64 A22 22 0 0 0 38 64 V110 Z" fill="${color}"/>`;
    case 'dots':
      return `<circle cx="28" cy="80" r="20" fill="${color}"/><circle cx="60" cy="40" r="20" fill="${color}" opacity="0.75"/><circle cx="92" cy="80" r="20" fill="${color}" opacity="0.5"/>`;
    case 'stripes':
      return `<rect x="8" y="8" width="104" height="104" rx="52" fill="${color}"/><path d="M30 78 L78 30 M44 92 L92 44" stroke="#fff" stroke-width="9" stroke-linecap="round"/>`;
    case 'chevron':
      return `<rect x="8" y="8" width="104" height="104" rx="28" fill="${color}"/><path d="M34 78 L60 48 L86 78" stroke="#fff" stroke-width="11" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    case 'columns':
      return `<path d="M60 6 L114 36 H6 Z" fill="${color}"/><path d="M16 44h16v50H16zM52 44h16v50H52zM88 44h16v50H88z" fill="${color}"/><rect x="6" y="100" width="108" height="14" rx="3" fill="${color}"/>`;
    default:
      return `<circle cx="60" cy="60" r="56" fill="${color}"/>`;
  }
}

/** A 600×200 logo: coloured mark on the left, name filling the rest (1 or 2 lines). */
function logoSvg(name, color, shape) {
  const lines = splitName(name);
  const textLeft = 186;
  const textWidth = 600 - textLeft - 8;
  const longest = Math.max(...lines.map((line) => line.length));
  const size = Math.min(lines.length > 1 ? 64 : 76, Math.floor(textWidth / (longest * 0.56)));
  const lineHeight = size * 1.04;
  const firstBaseline = 100 - ((lines.length - 1) * lineHeight) / 2 + size * 0.35;
  const tspans = lines
    .map(
      (line, i) =>
        `<tspan x="${textLeft}" y="${(firstBaseline + i * lineHeight).toFixed(1)}">${escapeXml(line)}</tspan>`,
    )
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="200" viewBox="0 0 600 200">
  <g transform="translate(8 25) scale(1.25)">${mark(shape, color)}</g>
  <text font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="${size}" font-weight="700" fill="#1b1f27" letter-spacing="-1">${tspans}</text>
</svg>`;
}

/** A 128×128 square logo: just the mark, on a transparent background. */
function markSvg(color, shape) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
  <g transform="translate(4 4)">${mark(shape, color)}</g>
</svg>`;
}

async function promptPassword(question) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });
  rl._writeToOutput = (text) => {
    if (text.includes(question)) process.stdout.write(text);
  };
  const answer = await new Promise((resolve) => rl.question(question, resolve));
  rl.close();
  process.stdout.write('\n');
  return answer;
}

// ---------------------------------------------------------------------------
// Upload
// ---------------------------------------------------------------------------
const supabase = createClient(url, anonKey, { auth: { persistSession: false } });

const adminIndex = process.argv.indexOf('--admin');
if (adminIndex !== -1) {
  const email = process.argv[adminIndex + 1];
  const password = await promptPassword(`Password for ${email}: `);
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    console.error(`Sign-in failed: ${error.message}`);
    process.exit(1);
  }
}

let uploaded = 0;
let skipped = 0;

async function upload(bucket, path, buffer, cacheSeconds) {
  const { error } = await supabase.storage.from(bucket).upload(path, buffer, {
    contentType: 'image/webp',
    cacheControl: String(cacheSeconds),
    upsert: false,
  });
  if (!error) {
    uploaded++;
    console.log(`  ✓ ${bucket}/${path}`);
    return;
  }
  if (/exists|duplicate/i.test(error.message)) {
    skipped++;
    return;
  }
  throw new Error(`${bucket}/${path}: ${error.message}`);
}

async function uploadVariants(
  bucket,
  basePath,
  source,
  sizes,
  { cacheSeconds = YEAR, quality = 78 } = {},
) {
  for (const [width, height] of sizes) {
    const buffer = await sharp(source)
      .resize(width, height, { fit: 'cover', position: 'attention' })
      .webp({ quality })
      .toBuffer();
    await upload(bucket, `${basePath}-${width}.webp`, buffer, cacheSeconds);
  }
}

console.log('Hero image');
const hero = await download(HERO_SOURCE);
await uploadVariants('site', 'hero/landscape', hero, SIZES.heroLandscape, {
  cacheSeconds: 300,
  quality: 72,
});
await uploadVariants('site', 'hero/portrait', hero, SIZES.heroPortrait, {
  cacheSeconds: 300,
  quality: 72,
});

console.log('Gallery photos');
for (const [name, id] of PHOTOS) {
  await uploadVariants('gallery', `seed/${name}`, await download(photoSource(id)), SIZES.photo);
}

console.log('Speaker and jury portraits');
for (const [name, id] of PORTRAITS) {
  await uploadVariants(
    'speakers',
    `seed/${name}`,
    await download(portraitSource(id)),
    SIZES.portrait,
  );
}

console.log('Partner logos (generated)');
for (const [name, label, color, shape] of LOGOS) {
  const svg = Buffer.from(logoSvg(label, color, shape));
  for (const [width, height] of SIZES.logo) {
    const buffer = await sharp(svg, { density: 144 })
      .resize(width, height)
      .webp({ quality: 90, alphaQuality: 100 })
      .toBuffer();
    await upload('partners', `seed/${name}-${width}.webp`, buffer, YEAR);
  }
}

console.log('Speaker organisation logos (generated)');
for (const [name, color, shape] of ORGANISATION_MARKS) {
  const svg = Buffer.from(markSvg(color, shape));
  for (const [width, height] of SIZES.mark) {
    const buffer = await sharp(svg, { density: 288 })
      .resize(width, height)
      .webp({ quality: 90, alphaQuality: 100 })
      .toBuffer();
    await upload('speakers', `seed/org-${name}-${width}.webp`, buffer, YEAR);
  }
}

console.log(`\nDone: ${uploaded} uploaded, ${skipped} already present.`);
