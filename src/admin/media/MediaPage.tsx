import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, ExternalLink, ImageUp, RefreshCw, Search, Trash2 } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { cn } from '@/lib/cn';
import { IMAGE_PRESETS, imageUrl } from '@/lib/images';
import { supabase } from '@/lib/supabase';
import type { Bucket, ImageAsset } from '@/lib/types';
import { useStaff } from '../auth/context';
import { db } from '../content/api';
import { ACCEPTED_IMAGES, readImage, uploadImage } from '../content/upload';
import { describeError } from '../lib/errors';
import { formatNumber, timeAgo } from '../lib/format';
import { Button, IconButton } from '../ui/Button';
import { PageHeader } from '../ui/Card';
import { confirmAction } from '../ui/confirm';
import { inputClass } from '../ui/Field';
import { Skeleton } from '../ui/Skeleton';
import { StateMessage } from '../ui/StateMessage';
import { toast } from '../ui/toast';

const BUCKETS: { id: Bucket; label: string; folder: string }[] = [
  { id: 'speakers', label: 'Speakers', folder: 'uploads' },
  { id: 'partners', label: 'Partners', folder: 'uploads' },
  { id: 'gallery', label: 'Gallery', folder: 'uploads' },
  { id: 'site', label: 'Pages', folder: 'pages' },
];

interface Asset {
  bucket: Bucket;
  /** Without the "-<width>.webp" ending. */
  path: string;
  widths: number[];
  files: string[];
  bytes: number;
  updated: string;
}

interface Usage {
  label: string;
  to: string;
  table: string;
  id: string;
  column: string;
}

async function listAll(
  bucket: Bucket,
  prefix = '',
  depth = 0,
): Promise<{ name: string; size: number; updated: string }[]> {
  const { data, error } = await supabase.storage
    .from(bucket)
    .list(prefix, { limit: 1000, sortBy: { column: 'name', order: 'asc' } });
  if (error) throw error;
  const out: { name: string; size: number; updated: string }[] = [];
  for (const item of data) {
    const full = prefix ? `${prefix}/${item.name}` : item.name;
    if (item.id === null) {
      if (depth < 4) out.push(...(await listAll(bucket, full, depth + 1)));
    } else if (item.name !== '.emptyFolderPlaceholder') {
      out.push({
        name: full,
        size: Number((item.metadata as { size?: number } | null)?.size ?? 0),
        updated: item.updated_at ?? item.created_at ?? '',
      });
    }
  }
  return out;
}

/** Every uploaded image, one card per image (all its sizes together). */
async function fetchAssets(): Promise<Asset[]> {
  const assets = new Map<string, Asset>();
  for (const { id: bucket } of BUCKETS) {
    for (const file of await listAll(bucket)) {
      const match = /^(.*)-(\d+)\.webp$/.exec(file.name);
      const path = match?.[1] ?? file.name;
      const key = `${bucket}/${path}`;
      const asset = assets.get(key) ?? {
        bucket,
        path,
        widths: [],
        files: [],
        bytes: 0,
        updated: '',
      };
      if (match?.[2]) asset.widths.push(Number(match[2]));
      asset.files.push(file.name);
      asset.bytes += file.size;
      if (file.updated > asset.updated) asset.updated = file.updated;
      assets.set(key, asset);
    }
  }
  return [...assets.values()].sort((a, b) => b.updated.localeCompare(a.updated));
}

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

/** Where each image is used: "bucket/path" → the items that show it. */
async function fetchUsage(): Promise<Map<string, Usage[]>> {
  const usage = new Map<string, Usage[]>();
  await Promise.all(
    SOURCES.map(async (source) => {
      const { data, error } = await db
        .from(source.table)
        .select(['id', source.name, ...source.columns].join(', '));
      if (error) throw error;
      for (const row of data as unknown as Record<string, unknown>[]) {
        for (const column of source.columns) {
          const image = row[column] as (ImageAsset & { portrait?: { path: string } }) | null;
          if (!image?.path) continue;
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
            const key = `${image.bucket}/${path}`;
            usage.set(key, [...(usage.get(key) ?? []), entry]);
          }
        }
      }
    }),
  );
  return usage;
}

/** Uploaded images: preview, sizes, where each is used; upload, replace everywhere, copy the address, delete. */
export default function MediaPage() {
  const queryClient = useQueryClient();
  const { isAdmin } = useStaff();
  const assets = useQuery({
    queryKey: ['admin', 'media', 'assets'],
    queryFn: fetchAssets,
    staleTime: 60_000,
  });
  const usage = useQuery({
    queryKey: ['admin', 'media', 'usage'],
    queryFn: fetchUsage,
    staleTime: 30_000,
  });
  const [bucket, setBucket] = useState<Bucket | 'all'>('all');
  const [search, setSearch] = useState('');
  const [unusedOnly, setUnusedOnly] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const replacing = useRef<Asset | null>(null);

  const usedBy = (asset: Asset) => usage.data?.get(`${asset.bucket}/${asset.path}`) ?? [];
  const needle = search.trim().toLowerCase();
  const shown = useMemo(
    () =>
      (assets.data ?? []).filter(
        (asset) =>
          (bucket === 'all' || asset.bucket === bucket) &&
          (!needle || asset.path.toLowerCase().includes(needle)) &&
          (!unusedOnly || !(usage.data?.get(`${asset.bucket}/${asset.path}`)?.length ?? 0)),
      ),
    [assets.data, bucket, needle, unusedOnly, usage.data],
  );
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ['admin', 'media'] });
  const isFixed = (asset: Asset) => asset.bucket === 'site' && asset.path.startsWith('hero/');
  const canWrite = (asset: Asset) =>
    isAdmin || asset.bucket !== 'site' || asset.path.startsWith('pages/');
  const largest = (asset: Asset) =>
    asset.widths.length
      ? imageUrl(asset.bucket, asset.path, Math.max(...asset.widths))
      : supabase.storage.from(asset.bucket).getPublicUrl(asset.path).data.publicUrl;
  const thumb = (asset: Asset) =>
    asset.widths.length
      ? imageUrl(asset.bucket, asset.path, Math.min(...asset.widths))
      : supabase.storage.from(asset.bucket).getPublicUrl(asset.path).data.publicUrl;

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    const target = replacing.current;
    replacing.current = null;
    const into = target?.bucket ?? (bucket === 'all' ? 'site' : bucket);
    const folder = BUCKETS.find((item) => item.id === into)?.folder ?? 'uploads';
    setBusy(target ? `${target.bucket}/${target.path}` : 'upload');
    try {
      const image = await readImage(file);
      const widths = target?.widths.length ? target.widths : [...IMAGE_PRESETS.photo];
      const asset = await uploadImage({
        image,
        crop: { x: 0, y: 0, w: 1, h: 1 },
        bucket: into,
        widths,
        alt: '',
        folder: target ? target.path.split('/').slice(0, -1).join('/') || folder : folder,
        name: file.name.replace(/\.[^.]+$/, ''),
      });
      URL.revokeObjectURL(image.src);
      if (target) {
        // The new image gets a new address (old addresses stay cached in browsers), and every
        // place that used the old one switches to it, keeping its description.
        for (const use of usedBy(target)) {
          const { data, error } = await db
            .from(use.table)
            .select(use.column)
            .eq('id', use.id)
            .single();
          if (error) throw error;
          const current = (data as unknown as Record<string, ImageAsset>)[use.column];
          const { error: updateError } = await db
            .from(use.table)
            .update({
              [use.column]: {
                ...current,
                path: asset.path,
                widths: asset.widths,
                width: asset.width,
                height: asset.height,
              },
            })
            .eq('id', use.id);
          if (updateError) throw updateError;
        }
        await supabase.storage.from(target.bucket).remove(target.files);
        toast.success('Image replaced', {
          description: usedBy(target).length
            ? `Updated in ${usedBy(target).length} place(s), live now.`
            : 'It was not used anywhere.',
        });
      } else {
        toast.success('Image uploaded', {
          description: 'Choose it in an editor, or copy its address.',
        });
      }
      refresh();
    } catch (error) {
      toast.error(target ? 'Not replaced' : 'Not uploaded', { description: describeError(error) });
    } finally {
      setBusy(null);
    }
  };

  const remove = async (asset: Asset) => {
    const uses = usedBy(asset);
    const ok = await confirmAction({
      title: uses.length ? 'Delete an image that is in use?' : 'Delete this image?',
      description: uses.length
        ? `It is used by ${uses.map((use) => use.label).join(', ')}. Those places will show no image. This cannot be undone.`
        : 'All its sizes are deleted. This cannot be undone.',
      confirmLabel: 'Delete',
      typeToConfirm: uses.length ? 'delete' : undefined,
    });
    if (!ok) return;
    setBusy(`${asset.bucket}/${asset.path}`);
    const { error } = await supabase.storage.from(asset.bucket).remove(asset.files);
    setBusy(null);
    if (error) {
      toast.error('Not deleted', { description: describeError(error) });
      return;
    }
    toast.success('Image deleted');
    refresh();
  };

  const totalBytes = (assets.data ?? []).reduce((sum, asset) => sum + asset.bytes, 0);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Media library"
        description={
          assets.data
            ? `${formatNumber(assets.data.length)} images · ${(totalBytes / 1024 / 1024).toFixed(1)} MB of the 1 GB on the free plan`
            : 'Every uploaded image.'
        }
        actions={
          <>
            <IconButton label="Refresh" onClick={refresh}>
              <RefreshCw aria-hidden="true" />
            </IconButton>
            <Button
              variant="primary"
              icon={<ImageUp aria-hidden="true" />}
              disabled={busy !== null}
              onClick={() => picker.current?.click()}
            >
              {busy === 'upload' ? 'Uploading…' : 'Upload'}
            </Button>
          </>
        }
      />
      <input
        ref={picker}
        type="file"
        accept={ACCEPTED_IMAGES}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          void onFile(event.target.files?.[0]);
          event.target.value = '';
        }}
      />
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative w-full sm:w-60">
          <span className="sr-only">Search images</span>
          <Search
            aria-hidden="true"
            className="text-a-faint absolute top-1/2 left-3 size-4 -translate-y-1/2"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by file name…"
            className={cn(inputClass, 'h-9 pl-9')}
          />
        </label>
        <div role="group" aria-label="Folder" className="flex flex-wrap gap-1">
          {[{ id: 'all' as const, label: 'All' }, ...BUCKETS].map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={bucket === item.id}
              onClick={() => setBucket(item.id)}
              className={cn(
                'rounded-full border px-3 py-1 text-[0.8125rem]',
                bucket === item.id
                  ? 'border-a-accent bg-a-accent-soft text-a-accent-text'
                  : 'border-a-border text-a-muted hover:bg-a-hover',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        <label className="text-a-muted flex items-center gap-1.5 text-[0.8125rem]">
          <input
            type="checkbox"
            checked={unusedOnly}
            onChange={(event) => setUnusedOnly(event.target.checked)}
            className="accent-a-accent size-4"
          />
          Not used anywhere
        </label>
        <p className="text-a-faint w-full text-[0.8125rem]">
          Uploads go to the chosen folder (
          {bucket === 'all' ? 'Pages' : BUCKETS.find((item) => item.id === bucket)?.label}). Images
          added in an editor are cropped there.
        </p>
      </div>

      {assets.isPending ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 10 }, (_, i) => (
            <Skeleton key={i} className="aspect-square" />
          ))}
        </div>
      ) : assets.isError ? (
        <StateMessage
          tone="error"
          title="The images could not be loaded"
          description={describeError(assets.error)}
          onRetry={refresh}
        />
      ) : !shown.length ? (
        <StateMessage
          title="No images here"
          description={
            unusedOnly ? 'Every image is in use.' : 'Upload one, or choose another folder.'
          }
        />
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
          {shown.map((asset) => {
            const key = `${asset.bucket}/${asset.path}`;
            const uses = usedBy(asset);
            const name = asset.path.split('/').pop() ?? asset.path;
            return (
              <li
                key={key}
                className={cn(
                  'border-a-border bg-a-surface flex flex-col overflow-hidden rounded-xl border',
                  busy === key && 'opacity-60',
                )}
              >
                <a
                  href={largest(asset)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-a-bg block aspect-[4/3]"
                >
                  <img
                    src={thumb(asset)}
                    alt={`Open ${name} full size`}
                    loading="lazy"
                    className="size-full object-contain"
                  />
                </a>
                <div className="flex flex-1 flex-col gap-1 p-3">
                  <p className="truncate font-medium" title={asset.path}>
                    {name}
                  </p>
                  <p className="text-a-faint text-[0.75rem]">
                    {BUCKETS.find((item) => item.id === asset.bucket)?.label} ·{' '}
                    {asset.widths.length
                      ? `${asset.widths.sort((a, b) => a - b).join(', ')} px`
                      : 'original'}{' '}
                    · {Math.max(1, Math.round(asset.bytes / 1024))} KB ·{' '}
                    {asset.updated ? timeAgo(asset.updated) : ''}
                  </p>
                  {uses.length ? (
                    <ul className="text-[0.75rem]">
                      {uses.slice(0, 3).map((use) => (
                        <li key={`${use.table}-${use.id}-${use.column}`} className="truncate">
                          <Link to={use.to} className="text-a-accent-text hover:underline">
                            {use.label}
                          </Link>
                        </li>
                      ))}
                      {uses.length > 3 ? (
                        <li className="text-a-muted">and {uses.length - 3} more</li>
                      ) : null}
                    </ul>
                  ) : (
                    <p className="text-a-warning text-[0.75rem]">
                      {usage.isPending ? 'Checking where it is used…' : 'Not used anywhere'}
                    </p>
                  )}
                  <div className="mt-auto flex items-center gap-0.5 pt-1">
                    <IconButton
                      label={`Copy the address of ${name}`}
                      size="sm"
                      onClick={() =>
                        void navigator.clipboard
                          .writeText(largest(asset))
                          .then(() => toast.success('Address copied'))
                      }
                    >
                      <Copy aria-hidden="true" />
                    </IconButton>
                    <a
                      href={largest(asset)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-a-muted hover:bg-a-hover hover:text-a-text inline-flex size-8 items-center justify-center rounded-md [&_svg]:size-4"
                    >
                      <ExternalLink aria-hidden="true" />
                      <span className="sr-only">Open {name} in a new tab</span>
                    </a>
                    {!isFixed(asset) && canWrite(asset) ? (
                      <>
                        <IconButton
                          label={`Replace ${name} everywhere`}
                          size="sm"
                          disabled={busy !== null}
                          onClick={() => {
                            replacing.current = asset;
                            picker.current?.click();
                          }}
                        >
                          <ImageUp aria-hidden="true" />
                        </IconButton>
                        <IconButton
                          label={`Delete ${name}`}
                          size="sm"
                          className="text-a-danger ml-auto"
                          disabled={busy !== null}
                          onClick={() => void remove(asset)}
                        >
                          <Trash2 aria-hidden="true" />
                        </IconButton>
                      </>
                    ) : (
                      <span className="text-a-faint ml-auto text-[0.6875rem]">
                        {isFixed(asset) ? 'Hero: change it in Pages' : 'Admins only'}
                      </span>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
