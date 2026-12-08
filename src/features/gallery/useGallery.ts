import { useContent } from '@/features/content/useContent';
import type { SiteContent } from '@/lib/types';

const selectGallery = (content: SiteContent) => content.gallery;

export function useGallery() {
  return useContent(selectGallery);
}
