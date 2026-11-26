#!/usr/bin/env node
/**
 * Makes the web versions of the official logo, public/brand/youthspeak-logo.png:
 *
 *   public/brand/youthspeak-logo-96.webp    header, footer and menu (2× of 48 px high)
 *   public/brand/youthspeak-logo-144.webp   the same for 3× screens
 *   public/brand/icon-192.png               browser icon: the speech bubble alone
 *   public/brand/apple-touch-icon.png       iPhone/iPad home-screen icon, on white
 *   public/favicon.ico                      16, 32 and 48 px
 *
 * The white version for dark backgrounds is the same file with a CSS filter (see Logo.tsx).
 * That works because the megaphone is cut out of the bubble, not drawn in white.
 *
 *   npm run brand:assets    # after replacing public/brand/youthspeak-logo.png
 */
import { writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const SOURCE = 'public/brand/youthspeak-logo.png';
const LOGO_HEIGHTS = [96, 144];
const TRANSPARENT = { r: 0, g: 0, b: 0, alpha: 0 };

const { data, info } = await sharp(SOURCE)
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });

// Top and bottom visible pixel of every column (-1 = empty column).
const columnTop = new Array(info.width).fill(-1);
const columnBottom = new Array(info.width).fill(-1);
for (let x = 0; x < info.width; x++) {
  for (let y = 0; y < info.height; y++) {
    if (data[(y * info.width + x) * 4 + 3] === 0) continue;
    if (columnTop[x] < 0) columnTop[x] = y;
    columnBottom[x] = y;
  }
}

/** Bounding box of the visible pixels in columns [from, to]. */
function box(from, to) {
  let top = Infinity;
  let bottom = -1;
  for (let x = from; x <= to; x++) {
    if (columnTop[x] < 0) continue;
    top = Math.min(top, columnTop[x]);
    bottom = Math.max(bottom, columnBottom[x]);
  }
  return { left: from, top, width: to - from + 1, height: bottom - top + 1 };
}

/** The colour of the logo if every fully opaque pixel has the same one, else null. */
function singleColour() {
  let colour = null;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] !== 255) continue;
    colour ??= { r: data[i], g: data[i + 1], b: data[i + 2] };
    const same =
      Math.abs(data[i] - colour.r) <= 2 &&
      Math.abs(data[i + 1] - colour.g) <= 2 &&
      Math.abs(data[i + 2] - colour.b) <= 2;
    if (!same) return null;
  }
  return colour;
}

const left = columnTop.findIndex((top) => top >= 0);
const right = columnTop.findLastIndex((top) => top >= 0);
if (left < 0) throw new Error(`${SOURCE} has no visible pixels.`);

// The speech bubble is the first block of columns, up to the first clear gap before the text.
const minGap = Math.ceil(info.width / 100);
let bubbleRight = right;
for (let x = left, empty = 0; x <= right; x++) {
  empty = columnTop[x] < 0 ? empty + 1 : 0;
  if (empty === minGap) {
    bubbleRight = x - minGap;
    break;
  }
}
if (bubbleRight === right)
  console.warn('! No gap between icon and text: icons use the whole logo.');

const logo = box(left, right);
const bubble = box(left, bubbleRight);
const ink = singleColour();

/**
 * Resizing leaves slightly different colours along the edges. For a one-colour logo, storing
 * that colour once plus the (anti-aliased) transparency gives identical pixels at half the size.
 */
async function clean(image) {
  if (!ink) return image;
  const { data: alpha, info: size } = await image
    .ensureAlpha()
    .extractChannel(3)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = size;
  return sharp({ create: { width, height, channels: 3, background: ink } }).joinChannel(alpha, {
    raw: { width, height, channels: 1 },
  });
}

const written = [];
async function save(path, buffer) {
  await writeFile(path, buffer);
  written.push(`  ${path}  ${(buffer.length / 1024).toFixed(1)} KB`);
}

for (const height of LOGO_HEIGHTS) {
  const image = await clean(sharp(SOURCE).extract(logo).resize({ height }));
  await save(
    `public/brand/youthspeak-logo-${height}.webp`,
    await image.webp({ lossless: true, effort: 6 }).toBuffer(),
  );
}

async function bubbleAt(size) {
  const image = await clean(
    sharp(SOURCE).extract(bubble).resize(size, size, { fit: 'contain', background: TRANSPARENT }),
  );
  return image.png({ compressionLevel: 9 }).toBuffer();
}

await save('public/brand/icon-192.png', await bubbleAt(192));

// iOS shows transparency as black, so the home-screen icon gets a white background.
const touchIcon = await sharp({
  create: { width: 180, height: 180, channels: 4, background: '#ffffff' },
})
  .composite([{ input: await bubbleAt(136) }])
  .png()
  .toBuffer();
await save(
  'public/brand/apple-touch-icon.png',
  await sharp(touchIcon).flatten({ background: '#ffffff' }).png({ compressionLevel: 9 }).toBuffer(),
);

await save(
  'public/favicon.ico',
  ico(await Promise.all([16, 32, 48].map(async (size) => ({ size, png: await bubbleAt(size) })))),
);

const largest = Math.max(...LOGO_HEIGHTS);
console.log(
  `Logo ${logo.width}×${logo.height} px, speech bubble ${bubble.width}×${bubble.height} px, ` +
    (ink ? `one colour rgb(${ink.r} ${ink.g} ${ink.b})` : 'several colours'),
);
console.log(written.join('\n'));
console.log(
  `Logo.tsx: width={${Math.round((logo.width * largest) / logo.height)}} height={${largest}}`,
);

/** An .ico file holding PNG images (supported by every current browser and Windows). */
function ico(images) {
  const header = Buffer.alloc(6 + 16 * images.length);
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ size, png }, i) => {
    const entry = 6 + 16 * i;
    header.writeUInt8(size % 256, entry); // 0 means 256
    header.writeUInt8(size % 256, entry + 1);
    header.writeUInt16LE(1, entry + 4); // colour planes
    header.writeUInt16LE(32, entry + 6); // bits per pixel
    header.writeUInt32LE(png.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += png.length;
  });
  return Buffer.concat([header, ...images.map(({ png }) => png)]);
}
