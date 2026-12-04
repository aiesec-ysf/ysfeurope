import { queryOptions, useQuery } from '@tanstack/react-query';
import { fetchRows } from '@/lib/query';
import { assertSupabaseConfigured, supabase } from '@/lib/supabase';
import type { Partner } from '@/lib/types';

export const partnersQuery = queryOptions({
  queryKey: ['public', 'partners'],
  queryFn: () => {
    assertSupabaseConfigured();
    return fetchRows<Partner>(
      supabase
        .from('partners')
        .select('id, slug, name, tier, website_url, linkedin_url, logo, description')
        .eq('is_published', true)
        .order('sort_order')
        .order('created_at'),
    );
  },
});

export function usePartners() {
  return useQuery(partnersQuery);
}
