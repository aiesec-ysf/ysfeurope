import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { HelmetProvider, type HelmetServerState } from 'react-helmet-async';
import { createQueryClient } from './queryClient';

interface AppProvidersProps {
  children: ReactNode;
  /** Prerendering passes its own client and collects <head> tags through helmetContext. */
  queryClient?: QueryClient;
  helmetContext?: { helmet?: HelmetServerState };
}

export function AppProviders({ children, queryClient, helmetContext }: AppProvidersProps) {
  const [client] = useState(() => queryClient ?? createQueryClient());
  return (
    <HelmetProvider context={helmetContext}>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </HelmetProvider>
  );
}
