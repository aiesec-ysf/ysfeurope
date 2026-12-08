import { useContent } from '@/features/content/useContent';
import type { PageText } from '@/lib/types';
import type { PageTextKey } from './keys';

/** One block of page copy by key, e.g. usePageText('home.about'). `data` is null if it isn't published. */
export function usePageText(key: PageTextKey) {
  return useContent((content): PageText | null => {
    const text = content.texts[key];
    return text ? { key, ...text } : null;
  });
}
