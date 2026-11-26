import { queryOptions, useQuery } from '@tanstack/react-query';
import { fetchRows } from '@/lib/query';
import { assertSupabaseConfigured, supabase } from '@/lib/supabase';
import type { PageText } from '@/lib/types';
import type { PageTextKey } from './keys';

/** All published page texts in one small request, shared by every page. */
export const pageTextsQuery = queryOptions({
  queryKey: ['public', 'page-texts'],
  queryFn: () => {
    assertSupabaseConfigured();
    return fetchRows<PageText>(
      supabase
        .from('page_texts')
        .select('key, eyebrow, title, body, image')
        .eq('is_published', true),
    );
  },
});

/** One block of page copy by key, e.g. usePageText('home.about'). `data` is null if it isn't published. */
export function usePageText(key: PageTextKey) {
  return useQuery({
    ...pageTextsQuery,
    select: (rows) => rows.find((row) => row.key === key) ?? null,
  });
}
