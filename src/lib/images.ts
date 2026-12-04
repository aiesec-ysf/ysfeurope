import { env } from './env';
import type { Bucket, ImageAsset } from './types';

const storageBase = `${env.supabaseUrl}/storage/v1`;

const encodePath = (path: string) => path.split('/').map(encodeURIComponent).join('/');

/** Public URL of one uploaded size of an image. */
export function imageUrl(bucket: Bucket, path: string, width: number): string {
  return `${storageBase}/object/public/${bucket}/${encodePath(path)}-${width}.webp`;
}

/** Widths offered to the browser when Supabase image transformations are enabled (Pro plan). */
const TRANSFORM_WIDTHS = [320, 480, 640, 960, 1280, 1600];

/** `srcset` for an image: one entry per uploaded size, or resized on the fly on Pro. */
export function srcSetFor(bucket: Bucket, path: string, widths: number[]): string {
  if (env.imageTransforms && widths.length > 0) {
    const largest = Math.max(...widths);
    const source = `${storageBase}/render/image/public/${bucket}/${encodePath(path)}-${largest}.webp`;
    return TRANSFORM_WIDTHS.filter((w) => w <= largest)
      .map((w) => `${source}?width=${w}&quality=75 ${w}w`)
      .join(', ');
  }
  return [...widths]
    .sort((a, b) => a - b)
    .map((w) => `${imageUrl(bucket, path, w)} ${w}w`)
    .join(', ');
}

/** A sensible `src` for browsers that ignore srcset: the second-smallest size. */
export function defaultSrc(image: Pick<ImageAsset, 'bucket' | 'path' | 'widths'>): string {
  const sorted = [...image.widths].sort((a, b) => a - b);
  const width = sorted[Math.min(1, sorted.length - 1)] ?? 960;
  return imageUrl(image.bucket, image.path, width);
}

/**
 * The hero image lives at fixed paths so the prerendered HTML can reference (and preload)
 * it before any data has loaded. The admin panel overwrites these files in place.
 */
export const HERO_IMAGE = {
  bucket: 'site' as const,
  landscape: { path: 'hero/landscape', widths: [960, 1600], width: 1600, height: 1000 },
  portrait: { path: 'hero/portrait', widths: [600, 900], width: 900, height: 1600 },
};

/** Upload sizes per kind of image (the admin uploader and the seed script both use these). */
export const IMAGE_PRESETS = {
  photo: [480, 960, 1600],
  portrait: [480, 960],
  logo: [300, 600],
  /** Square logos, e.g. a speaker's organisation. */
  mark: [64, 128],
} as const;
