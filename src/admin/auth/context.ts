import type { User } from '@supabase/supabase-js';
import { createContext, useContext } from 'react';
import type { Database } from '@/lib/database.types';

export type Role = Database['public']['Enums']['app_role'];

export interface StaffProfile {
  id: string;
  email: string;
  full_name: string;
  role: Role;
}

export type AuthState =
  | { status: 'loading' }
  | { status: 'signed-out' }
  /** Signed in, but the account has no role (not or no longer on the team). */
  | { status: 'no-access'; user: User }
  | { status: 'error'; user: User; error: unknown; retry: () => void }
  | { status: 'staff'; user: User; profile: StaffProfile; isAdmin: boolean };

export interface AuthContextValue {
  state: AuthState;
  /** Why an email link did not sign the person in (expired, already used…). */
  linkError: string | null;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth is only available inside the admin.');
  return value;
}

/** The signed-in team member; only inside the screens behind RequireStaff. */
export function useStaff(): Extract<AuthState, { status: 'staff' }> {
  const { state } = useAuth();
  if (state.status !== 'staff') throw new Error('useStaff is only available to the team.');
  return state;
}

/** Where email links (sign-in, password reset) bring people back to. */
export const adminUrl = (path = '') =>
  `${window.location.origin}${import.meta.env.BASE_URL}admin${path}`;
