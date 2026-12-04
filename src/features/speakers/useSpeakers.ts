import { queryOptions, useQuery } from '@tanstack/react-query';
import { fetchRows } from '@/lib/query';
import { assertSupabaseConfigured, supabase } from '@/lib/supabase';
import type { Speaker } from '@/lib/types';

export const speakersQuery = queryOptions({
  queryKey: ['public', 'speakers'],
  queryFn: () => {
    assertSupabaseConfigured();
    return fetchRows<Speaker>(
      supabase
        .from('speakers')
        .select(
          'id, slug, name, role, organisation, organisation_logo, bio, photo, linkedin_url, instagram_url, website_url',
        )
        .eq('is_published', true)
        .order('sort_order')
        .order('name'),
    );
  },
});

export function useSpeakers() {
  return useQuery(speakersQuery);
}
