import { QueryClient } from '@tanstack/react-query';
import { seedSiteContent } from '@/features/content/siteContent';
import { PUBLIC_STALE_TIME } from '@/lib/query';

export function createQueryClient(): QueryClient {
  const client = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: PUBLIC_STALE_TIME,
        gcTime: 30 * 60 * 1000,
        retry: 2,
        refetchOnWindowFocus: true,
      },
    },
  });
  // Real content for the very first render, without waiting for the network.
  seedSiteContent(client);
  return client;
}
