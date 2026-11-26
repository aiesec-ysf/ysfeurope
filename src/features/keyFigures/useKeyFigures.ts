import { queryOptions, useQuery } from '@tanstack/react-query';
import { fetchRows } from '@/lib/query';
import { assertSupabaseConfigured, supabase } from '@/lib/supabase';
import type { KeyFigure, KeyFigureContext } from '@/lib/types';

export const keyFiguresQuery = queryOptions({
  queryKey: ['public', 'key-figures'],
  queryFn: () => {
    assertSupabaseConfigured();
    return fetchRows<KeyFigure>(
      supabase
        .from('key_figures')
        .select('id, context, value, label')
        .eq('is_published', true)
        .order('sort_order'),
    );
  },
});

export function useKeyFigures(context: KeyFigureContext) {
  return useQuery({
    ...keyFiguresQuery,
    select: (rows) => rows.filter((row) => row.context === context),
  });
}
