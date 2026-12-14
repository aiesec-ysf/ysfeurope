import { queryOptions, type QueryClient } from '@tanstack/react-query';
import snapshot from '@/content/snapshot.json';
import { PUBLIC_STALE_TIME } from '@/lib/query';
import { assertSupabaseConfigured, supabase } from '@/lib/supabase';
import type { SiteContent } from '@/lib/types';

/**
 * All public content comes from one Supabase request (`site_content()`), cached under one
 * query key. Every page reads slices of it (see useContent), so a page makes one request at
 * most, and live updates refresh everything at once.
 *
 * Start-up never waits for the network: the query starts with the newest content available
 * offline (the copy saved by the last visit, or the snapshot bundled at build time), marked
 * as stale, so the first render shows real content and the latest version replaces it
 * moments later (stale-while-revalidate).
 */
export const SITE_CONTENT_KEY = ['site-content'] as const;

/** localStorage key; listed in the cookie list as strictly necessary. */
const CACHE_KEY = 'ysf:content';
/** Raise when SiteContent changes shape, so old saved copies are ignored. */
const CACHE_SCHEMA = 1;

const bundled = snapshot as unknown as SiteContent;

function isSiteContent(value: unknown): value is SiteContent {
  const content = value as SiteContent | null;
  return (
    typeof content?.version === 'number' &&
    typeof content.settings === 'object' &&
    typeof content.texts === 'object' &&
    Array.isArray(content.speakers) &&
    Array.isArray(content.agenda)
  );
}

function readSavedCopy(): SiteContent | null {
  try {
    const saved = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null') as {
      schema?: number;
      content?: unknown;
    } | null;
    return saved?.schema === CACHE_SCHEMA && isSiteContent(saved.content) ? saved.content : null;
  } catch {
    return null;
  }
}

function saveCopy(content: SiteContent) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ schema: CACHE_SCHEMA, content }));
  } catch {
    // Storage full or blocked: the site works without the saved copy.
  }
}

/** The newest content available without the network. */
export function offlineContent(): SiteContent {
  const saved = typeof window === 'undefined' ? null : readSavedCopy();
  return saved && saved.version >= bundled.version ? saved : bundled;
}

export async function fetchSiteContent(): Promise<SiteContent> {
  assertSupabaseConfigured();
  const { data, error } = await supabase.rpc('site_content');
  if (error) throw error;
  if (!isSiteContent(data)) throw new Error('The content has an unexpected shape.');
  saveCopy(data);
  return data;
}

export const siteContentQuery = queryOptions({
  queryKey: SITE_CONTENT_KEY,
  queryFn: fetchSiteContent,
  staleTime: PUBLIC_STALE_TIME,
});

/** Puts the offline content in the cache, stale, so the first render needs no network. */
export function seedSiteContent(queryClient: QueryClient) {
  queryClient.setQueryData(SITE_CONTENT_KEY, offlineContent(), { updatedAt: 0 });
}
