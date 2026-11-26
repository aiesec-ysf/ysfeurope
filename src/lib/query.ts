import type { PostgrestError } from '@supabase/supabase-js';

type Result = { data: unknown; error: PostgrestError | null };

/** Awaits a Supabase query and returns its rows, throwing on error (TanStack Query shows the error state). */
export async function fetchRows<T>(query: PromiseLike<Result>): Promise<T[]> {
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as T[];
}

/** Awaits a single-row Supabase query (`.single()`), throwing on error. */
export async function fetchOne<T>(query: PromiseLike<Result>): Promise<T> {
  const { data, error } = await query;
  if (error) throw error;
  return data as T;
}

/** Public content is cached for 5 minutes; a fresh page load always fetches the latest version. */
export const PUBLIC_STALE_TIME = 5 * 60 * 1000;
