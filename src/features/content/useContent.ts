import { useQuery } from '@tanstack/react-query';
import type { SiteContent } from '@/lib/types';
import { siteContentQuery } from './siteContent';

/**
 * A slice of the site content, e.g. `useContent((content) => content.speakers)`.
 *
 * The content is always there (seeded at start-up from the saved copy or the bundled
 * snapshot), so pages render at once. A failed background refresh keeps showing what is
 * there: `isError` is only true when there is nothing to show at all. Define `select` outside
 * the component (or memoise it) when it does real work.
 */
export function useContent<T>(select: (content: SiteContent) => T) {
  const query = useQuery({ ...siteContentQuery, select });
  const hasData = query.data !== undefined;
  return {
    data: query.data as T,
    isPending: !hasData && query.isPending,
    isError: !hasData && query.isError,
    isSuccess: hasData,
    refetch: query.refetch,
  };
}
