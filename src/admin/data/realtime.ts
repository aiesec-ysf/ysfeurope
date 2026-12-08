import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { countryName } from '../lib/format';
import { createStore, useStore } from '../lib/store';
import { patchRegistrations, type RegistrationChange } from '../people/registrations';
import { toast } from '../ui/toast';

export type LiveStatus = 'connecting' | 'live' | 'reconnecting';

const liveStatus = createStore<LiveStatus>('connecting');
export const useLiveStatus = () => useStore(liveStatus);

/** The last content change that arrived live: open editors warn when it is theirs. */
export interface ContentChange {
  table: string;
  rowId: string;
  by: string | null;
  receivedAt: number;
}
export const contentChanges = createStore<ContentChange | null>(null);

/** Registrations that arrived while the admin was open, for a brief highlight. */
export const freshRegistrations = createStore<ReadonlySet<string>>(new Set());

interface NewRegistration {
  id: string;
  full_name?: string;
  country?: string;
}

interface NewInquiry {
  company?: string;
  contact_name?: string;
}

/**
 * Keeps the admin current: new or changed registrations, inquiries and content arrive through
 * Supabase Realtime, refresh what is on screen, and new submissions show a toast. After a
 * reconnect, everything is fetched again so nothing is missed.
 */
export function useAdminRealtime(): void {
  const queryClient = useQueryClient();

  useEffect(() => {
    const refresh = (...keys: string[]) => {
      for (const key of keys) void queryClient.invalidateQueries({ queryKey: ['admin', key] });
    };
    let dropped = false;

    // Registration changes can come by the thousand (a bulk status change): they are applied
    // together a moment later, with one toast for the new ones.
    let queue: RegistrationChange[] = [];
    let flushTimer: number | undefined;
    let settleTimer: number | undefined;
    const flush = () => {
      flushTimer = undefined;
      const changes = queue;
      queue = [];
      if (changes.length > 200) {
        // A bulk change: the live feed may not carry every row, so the list is fetched again
        // now and once more when the burst is over.
        void queryClient.invalidateQueries({ queryKey: ['admin', 'registrations'] });
        window.clearTimeout(settleTimer);
        settleTimer = window.setTimeout(
          () => void queryClient.invalidateQueries({ queryKey: ['admin', 'registrations'] }),
          5000,
        );
      } else {
        patchRegistrations(queryClient, changes);
      }
      const added = changes.flatMap((change) =>
        change.type === 'INSERT' && change.row ? [change.row as unknown as NewRegistration] : [],
      );
      if (added.length) {
        freshRegistrations.set(
          new Set([...freshRegistrations.get(), ...added.map((row) => row.id)]),
        );
        const [one] = added;
        toast.info(added.length === 1 ? 'New registration' : `${added.length} new registrations`, {
          description:
            added.length === 1 && one
              ? [one.full_name, one.country ? countryName(one.country) : '']
                  .filter(Boolean)
                  .join(' · ')
              : undefined,
        });
      }
      refresh('registration-stats', 'activity');
    };
    const enqueue = (change: RegistrationChange) => {
      queue.push(change);
      flushTimer ??= window.setTimeout(flush, 300);
    };

    const channel = supabase
      .channel('admin-live')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'registrations' },
        (payload) => enqueue({ type: 'INSERT', row: payload.new }),
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'registrations' },
        (payload) => enqueue({ type: 'UPDATE', row: payload.new }),
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'registrations' },
        (payload) => enqueue({ type: 'DELETE', id: (payload.old as { id?: string }).id }),
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'partner_inquiries' },
        (payload) => {
          const row = payload.new as NewInquiry;
          toast.info('New partnership inquiry', {
            description: [row.company, row.contact_name].filter(Boolean).join(' · '),
          });
          refresh('inquiries', 'inquiries-unread', 'activity');
        },
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'partner_inquiries' },
        () => refresh('inquiries', 'inquiries-unread'),
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'partner_inquiries' },
        () => refresh('inquiries', 'inquiries-unread', 'activity'),
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'content_history' },
        (payload) => {
          const row = payload.new as {
            table_name?: string;
            row_id?: string;
            changed_by?: string | null;
          };
          if (row.table_name && row.row_id) {
            contentChanges.set({
              table: row.table_name,
              rowId: row.row_id,
              by: row.changed_by ?? null,
              receivedAt: Date.now(),
            });
          }
          refresh('activity', 'content', 'settings', 'media');
        },
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          // Back after a drop: fetch what may have changed meanwhile.
          if (dropped) void queryClient.invalidateQueries({ queryKey: ['admin'] });
          dropped = false;
          liveStatus.set('live');
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          dropped = true;
          liveStatus.set('reconnecting');
        }
      });

    return () => {
      window.clearTimeout(flushTimer);
      window.clearTimeout(settleTimer);
      void supabase.removeChannel(channel);
      liveStatus.set('connecting');
    };
  }, [queryClient]);
}
