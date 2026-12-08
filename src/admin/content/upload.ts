import { supabase } from '@/lib/supabase';
import type { Bucket, ImageAsset } from '@/lib/types';
import { slugify } from './validate';

/** A crop as fractions of the image (0–1). */
export interface Crop {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const ACCEPTED_IMAGES = 'image/jpeg,image/png,image/webp,image/gif,image/avif';
const MAX_SOURCE_MB = 25;

/** Opens a chosen file as an image (checked first). */
export function readImage(file: File): Promise<HTMLImageElement> {
  if (!ACCEPTED_IMAGES.split(',').includes(file.type)) {
    return Promise.reject(new Error('Choose a JPEG, PNG, WebP, GIF or AVIF image.'));
  }
  if (file.size > MAX_SOURCE_MB * 1024 * 1024) {
    return Promise.reject(new Error(`Choose an image under ${MAX_SOURCE_MB} MB.`));
  }
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('This file could not be opened as an image.'));
    image.src = URL.createObjectURL(file);
  });
}

async function render(image: HTMLImageElement, crop: Crop, width: number) {
  const sw = crop.w * image.naturalWidth;
  const sh = crop.h * image.naturalHeight;
  const height = Math.max(1, Math.round((width * sh) / sw));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser cannot resize images.');
  context.imageSmoothingQuality = 'high';
  context.drawImage(
    image,
    crop.x * image.naturalWidth,
    crop.y * image.naturalHeight,
    sw,
    sh,
    0,
    0,
    width,
    height,
  );
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/webp', 0.82),
  );
  if (!blob || blob.type !== 'image/webp') {
    throw new Error('This browser cannot make WebP images. Try a recent Chrome, Edge or Firefox.');
  }
  return { blob, height };
}

interface UploadOptions {
  image: HTMLImageElement;
  crop: Crop;
  bucket: Bucket;
  widths: readonly number[];
  alt: string;
  /** New files go here, under a fresh name made from `name`. */
  folder?: string;
  name?: string;
  /** Overwrite fixed files instead (the hero image): every width is made. */
  fixedPath?: string;
}

/** Crops, makes each size as WebP and uploads them: `<path>-<width>.webp`. */
export async function uploadImage(options: UploadOptions): Promise<ImageAsset> {
  const { image, crop, bucket, fixedPath } = options;
  const sourceWidth = Math.round(crop.w * image.naturalWidth);
  let widths = fixedPath ? [...options.widths] : options.widths.filter((w) => w <= sourceWidth);
  if (!widths.length)
    widths = [Math.max(1, Math.min(sourceWidth, options.widths[0] ?? sourceWidth))];
  const random = Math.random().toString(36).slice(2, 8);
  const path = fixedPath ?? `${options.folder}/${slugify(options.name ?? '') || 'image'}-${random}`;
  let height = 0;
  for (const width of widths) {
    const out = await render(image, crop, width);
    height = out.height;
    const { error } = await supabase.storage
      .from(bucket)
      .upload(`${path}-${width}.webp`, out.blob, {
        contentType: 'image/webp',
        // Fixed files change in place: short cache. New files never change: cached for a year.
        cacheControl: fixedPath ? '300' : '31536000',
        upsert: Boolean(fixedPath),
      });
    if (error) throw error;
  }
  return { bucket, path, widths, width: Math.max(...widths), height, alt: options.alt };
}
