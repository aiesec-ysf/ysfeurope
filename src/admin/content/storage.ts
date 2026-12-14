import { supabase } from '@/lib/supabase';
import type { Bucket } from '@/lib/types';
import { db } from './api';

/** An image as content stores it; its files are `<path>-<width>.webp`. */
export interface StoredImage {
  bucket: Bucket;
  path: string;
  widths: number[];
  portrait?: { path: string; widths: number[] };
}

/** An item that shows an image, and where to edit it. */
export interface Usage {
  label: string;
  to: string;
  table: string;
  id: string;
  column: string;
}

/** Every place content can show an image: the table, its image columns, how to name the item. */
const SOURCES = [
  {
    table: 'speakers',
    columns: ['photo', 'organisation_logo'],
    name: 'name',
    label: 'Speaker',
    to: '/admin/speakers',
  },
  { table: 'partners', columns: ['logo'], name: 'name', label: 'Partner', to: '/admin/partners' },
  {
    table: 'gallery_photos',
    columns: ['image'],
    name: 'caption',
    label: 'Gallery',
    to: '/admin/gallery',
  },
  {
    table: 'testimonials',
    columns: ['photo'],
    name: 'author_name',
    label: 'Testimonial',
    to: '/admin/testimonials',
  },
  {
    table: 'hackathon_items',
    columns: ['image'],
    name: 'title',
    label: 'Hackathon',
    to: '/admin/hackathon',
  },
  {
    table: 'page_texts',
    columns: ['image'],
    name: 'key',
    label: 'Page section',
    to: '/admin/content',
  },
  {
    table: 'event_settings',
    columns: ['hero_image', 'og_image'],
    name: 'site_name',
    label: 'Settings',
    to: '/admin/settings',
  },
] as const;

export const imageKey = (bucket: string, path: string) => `${bucket}/${path}`;

const isImage = (value: unknown): value is StoredImage => {
  const image = value as StoredImage | null;
  return (
    typeof image === 'object' &&
    image !== null &&
    typeof image.bucket === 'string' &&
    typeof image.path === 'string' &&
    Array.isArray(image.widths)
  );
};

/** The images that rows show, in whatever column. */
export function imagesIn(...rows: (Record<string, unknown> | null | undefined)[]): StoredImage[] {
  return rows.flatMap((row) => Object.values(row ?? {}).filter(isImage));
}

/** The hero's files have fixed names (the pages' HTML points to them): replaced, never deleted. */
export const isFixedImage = (image: Pick<StoredImage, 'bucket' | 'path'>) =>
  image.bucket === 'site' && image.path.startsWith('hero/');

/** Where each image is used: "bucket/path" → the items that show it. */
export async function fetchImageUsage(): Promise<Map<string, Usage[]>> {
  const usage = new Map<string, Usage[]>();
  await Promise.all(
    SOURCES.map(async (source) => {
      const { data, error } = await db
        .from(source.table)
        .select(['id', source.name, ...source.columns].join(', '));
      if (error) throw error;
      for (const row of data as unknown as Record<string, unknown>[]) {
        for (const column of source.columns) {
          const image = row[column];
          if (!isImage(image)) continue;
          const name = String(row[source.name] ?? '');
          const to =
            source.table === 'event_settings' || source.table === 'page_texts'
              ? source.to
              : `${source.to}?edit=${String(row.id)}`;
          const entry = {
            label: `${source.label}${name ? `: ${name}` : ''}`,
            to,
            table: source.table,
            id: String(row.id),
            column,
          };
          for (const path of [image.path, image.portrait?.path].filter(Boolean) as string[]) {
            const key = imageKey(image.bucket, path);
            usage.set(key, [...(usage.get(key) ?? []), entry]);
          }
        }
      }
    }),
  );
  return usage;
}

/** Deletes files in batches (the Storage API takes up to 1,000 names a call). */
export async function removeFiles(bucket: string, files: string[]): Promise<void> {
  for (let i = 0; i < files.length; i += 1000) {
    const { error } = await supabase.storage.from(bucket).remove(files.slice(i, i + 1000));
    if (error) throw error;
  }
}

/**
 * Deletes the files of these images once nothing shows them any more. An image another item
 * still uses (a duplicate, the same photo on a page) stays, and so does the hero. Best effort:
 * anything left behind appears in the Media library under "Not used anywhere".
 */
export async function removeUnusedImages(images: StoredImage[]): Promise<number> {
  const candidates = new Map(
    images
      .filter((image) => !isFixedImage(image))
      .map((image) => [imageKey(image.bucket, image.path), image]),
  );
  if (!candidates.size) return 0;
  try {
    const usage = await fetchImageUsage();
    const files = new Map<string, string[]>();
    let removed = 0;
    for (const [key, image] of candidates) {
      if (usage.has(key)) continue;
      const names = image.widths.map((width) => `${image.path}-${width}.webp`);
      files.set(image.bucket, [...(files.get(image.bucket) ?? []), ...names]);
      removed += 1;
    }
    for (const [bucket, names] of files) await removeFiles(bucket, names);
    return removed;
  } catch (error) {
    console.warn('Unused images were not deleted:', error);
    return 0;
  }
}
