import { queryOptions, useQuery } from '@tanstack/react-query';
import { fetchRows } from '@/lib/query';
import { assertSupabaseConfigured, supabase } from '@/lib/supabase';
import type { GalleryPhoto } from '@/lib/types';

export const galleryQuery = queryOptions({
  queryKey: ['public', 'gallery'],
  queryFn: () => {
    assertSupabaseConfigured();
    return fetchRows<GalleryPhoto>(
      supabase
        .from('gallery_photos')
        .select('id, image, caption')
        .eq('is_published', true)
        .order('sort_order')
        .order('created_at'),
    );
  },
});

export function useGallery() {
  return useQuery(galleryQuery);
}
