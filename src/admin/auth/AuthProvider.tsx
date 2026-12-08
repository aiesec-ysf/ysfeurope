import type { Session } from '@supabase/supabase-js';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import { AuthContext, type AuthContextValue, type AuthState, type StaffProfile } from './context';

/** Set while someone from the team is signed in, so the site's statistics leave them out. */
const EXCLUDE_ANALYTICS_KEY = 'ysf:exclude-analytics';

/** An email link that failed comes back with the reason in the URL fragment. */
function readLinkError(): string | null {
  const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const description = params.get('error_description');
  if (!description) return null;
  if (params.get('error_code') === 'otp_expired') {
    return 'That sign-in link has expired or was already used. Ask for a new one below.';
  }
  return description.replace(/\+/g, ' ');
}

/**
 * Who is signed in, and whether the account is on the organising team: Supabase Auth for the
 * session, `profiles.role` for the access (admin or editor).
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  // undefined until Supabase has read the stored session.
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [linkError] = useState(readLinkError);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      // A sign-in link leaves an empty "#" at the end of the address: tidy it.
      if (window.location.href.endsWith('#')) {
        window.history.replaceState(
          window.history.state,
          '',
          `${window.location.pathname}${window.location.search}`,
        );
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const user = session?.user ?? null;
  const profile = useQuery({
    queryKey: ['admin', 'profile', user?.id],
    enabled: Boolean(user),
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, email, full_name, role')
        .eq('id', user?.id ?? '')
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const state = useMemo<AuthState>(() => {
    if (session === undefined) return { status: 'loading' };
    if (!user) return { status: 'signed-out' };
    if (profile.isPending) return { status: 'loading' };
    if (profile.isError) {
      return { status: 'error', user, error: profile.error, retry: () => void profile.refetch() };
    }
    const row = profile.data;
    if (!row?.role) return { status: 'no-access', user };
    return {
      status: 'staff',
      user,
      profile: row as StaffProfile,
      isAdmin: row.role === 'admin',
    };
  }, [session, user, profile]);

  useEffect(() => {
    if (state.status !== 'staff') return;
    try {
      localStorage.setItem(EXCLUDE_ANALYTICS_KEY, '1');
    } catch {
      // Storage blocked: the visits of this browser may be counted.
    }
  }, [state.status]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    queryClient.removeQueries({ queryKey: ['admin'] });
  }, [queryClient]);

  const value = useMemo<AuthContextValue>(
    () => ({ state, linkError, signOut }),
    [state, linkError, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
