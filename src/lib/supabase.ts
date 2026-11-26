import { createClient } from '@supabase/supabase-js';
import type { Database } from './database.types';
import { env, isSupabaseConfigured } from './env';

/**
 * The one Supabase client for the whole app, created with the public anon key only.
 * Without configuration (e.g. a fresh checkout) it points at a dummy URL and every query
 * fails with a clear message instead of crashing the app.
 */
export const supabase = createClient<Database>(
  isSupabaseConfigured ? env.supabaseUrl : 'https://not-configured.invalid',
  isSupabaseConfigured ? env.supabaseAnonKey : 'not-configured',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  },
);

export class SupabaseConfigError extends Error {
  constructor() {
    super(
      'Supabase is not configured. Copy .env.example to .env.local and fill in your project URL and anon key.',
    );
    this.name = 'SupabaseConfigError';
  }
}

export function assertSupabaseConfigured(): void {
  if (!isSupabaseConfigured) throw new SupabaseConfigError();
}
