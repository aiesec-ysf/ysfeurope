#!/usr/bin/env node
/**
 * Makes public/brand/og-image.jpg, the default link-preview image (1200 × 630) used when a page
 * and the settings have no preview image of their own: the logo in white on a brand-purple
 * gradient. No text is baked in, so it never goes out of date.
 *
 *   npm run brand:og-image    # after replacing public/brand/youthspeak-logo.png
 */
import sharp from 'sharp';

const SOURCE = 'public/brand/youthspeak-logo.png';
const TARGET = 'public/brand/og-image.jpg';
const WIDTH = 1200;
const HEIGHT = 630;
const LOGO_WIDTH = 640;

// Brand purple, deepening towards the bottom right, with a soft light circle top right.
const background = Buffer.from(`
<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">
  <defs>
    <linearGradient id="base" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#7552cc"/>
      <stop offset="1" stop-color="#3f2a80"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.85" cy="0.1" r="0.6">
      <stop offset="0" stop-color="#987dd9" stop-opacity="0.55"/>
      <stop offset="1" stop-color="#987dd9" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="100%" height="100%" fill="url(#base)"/>
  <rect width="100%" height="100%" fill="url(#glow)"/>
</svg>`);

// The logo in white: its own transparency, filled with white.
const logo = await sharp(SOURCE).resize({ width: LOGO_WIDTH }).ensureAlpha().toBuffer();
const { height: logoHeight = 0 } = await sharp(logo).metadata();
const alpha = await sharp(logo).extractChannel('alpha').toBuffer();
const whiteLogo = await sharp({
  create: { width: LOGO_WIDTH, height: logoHeight, channels: 3, background: '#ffffff' },
})
  .joinChannel(alpha)
  .png()
  .toBuffer();

await sharp(background)
  .composite([
    {
      input: whiteLogo,
      left: Math.round((WIDTH - LOGO_WIDTH) / 2),
      top: Math.round((HEIGHT - logoHeight) / 2),
    },
  ])
  .jpeg({ quality: 86, mozjpeg: true })
  .toFile(TARGET);

console.log(`${TARGET}: ${WIDTH} × ${HEIGHT}`);
