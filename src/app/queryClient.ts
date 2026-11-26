import { QueryClient } from '@tanstack/react-query';
import { PUBLIC_STALE_TIME } from '@/lib/query';

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: PUBLIC_STALE_TIME,
        gcTime: 30 * 60 * 1000,
        retry: 2,
        refetchOnWindowFocus: true,
      },
    },
  });
}
