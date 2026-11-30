import { queryOptions, useQuery } from '@tanstack/react-query';
import { fetchRows } from '@/lib/query';
import { assertSupabaseConfigured, supabase } from '@/lib/supabase';
import type { HackathonItem, HackathonItemKind } from '@/lib/types';

/** All published hackathon items (steps, timeline, prizes, rules, jury) in one request. */
export const hackathonItemsQuery = queryOptions({
  queryKey: ['public', 'hackathon-items'],
  queryFn: () => {
    assertSupabaseConfigured();
    return fetchRows<HackathonItem>(
      supabase
        .from('hackathon_items')
        .select('id, kind, title, subtitle, description, image')
        .eq('is_published', true)
        .order('sort_order'),
    );
  },
});

export function useHackathonItems(kind: HackathonItemKind) {
  return useQuery({
    ...hackathonItemsQuery,
    select: (rows) => rows.filter((row) => row.kind === kind),
  });
}
