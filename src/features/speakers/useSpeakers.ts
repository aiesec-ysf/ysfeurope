import { useContent } from '@/features/content/useContent';
import type { SiteContent } from '@/lib/types';

const selectSpeakers = (content: SiteContent) => content.speakers;

/** Published speakers in display order. */
export function useSpeakers() {
  return useContent(selectSpeakers);
}
