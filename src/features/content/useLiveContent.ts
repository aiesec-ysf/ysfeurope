import { useQueryClient } from '@tanstack/react-query';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { useEffect } from 'react';
import { isSupabaseConfigured } from '@/lib/env';
import { supabase } from '@/lib/supabase';
import { SITE_CONTENT_KEY } from './siteContent';

/** Changes often come in bursts (a reorder, a page of edits): wait this long, then fetch once. */
const DEBOUNCE_MS = 150;
/** A hidden tab lets go of its live connection after this long, and catches up when shown. */
const RELEASE_HIDDEN_AFTER_MS = 60_000;

/**
 * Keeps open pages up to date: every content change in the admin bumps one row
 * (`content_version`), Realtime tells this page, and it fetches the content again. Edits show
 * up on open pages within about a second, without a reload.
 *
 * The connection starts once the page is idle (it never competes with the first paint), is
 * released while the tab is hidden, and after any reconnect the page fetches once to catch up
 * on what it may have missed.
 */
export function useLiveContent() {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    let channel: RealtimeChannel | null = null;
    let refreshTimer: number | undefined;
    let releaseTimer: number | undefined;
    let joinedBefore = false;

    const refresh = () => {
      window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => {
        void queryClient.invalidateQueries({ queryKey: SITE_CONTENT_KEY });
      }, DEBOUNCE_MS);
    };

    const connect = () => {
      if (channel) return;
      channel = supabase
        .channel('site-content')
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'content_version' },
          refresh,
        )
        .subscribe((status) => {
          if (status !== 'SUBSCRIBED') return;
          // The first join follows the page's own fetch; later joins may have missed changes.
          if (joinedBefore) refresh();
          joinedBefore = true;
        });
    };

    const release = () => {
      if (!channel) return;
      void supabase.removeChannel(channel);
      channel = null;
    };

    const onVisibilityChange = () => {
      window.clearTimeout(releaseTimer);
      if (document.hidden) {
        releaseTimer = window.setTimeout(release, RELEASE_HIDDEN_AFTER_MS);
      } else {
        connect();
      }
    };

    const idle = window.requestIdleCallback ?? ((run: () => void) => window.setTimeout(run, 1500));
    const cancelIdle = window.cancelIdleCallback ?? window.clearTimeout;
    const idleHandle = idle(() => {
      if (!document.hidden) connect();
    });
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      cancelIdle(idleHandle);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.clearTimeout(refreshTimer);
      window.clearTimeout(releaseTimer);
      release();
    };
  }, [queryClient]);
}
