/**
 * Build-time configuration. Every value here ends up in the public JavaScript bundle,
 * which is fine: the anon key is meant to be public and security comes from RLS.
 * The service-role key must never be referenced anywhere in src/.
 */
const trimSlash = (value: string | undefined) => (value ?? '').trim().replace(/\/+$/, '');

export const env = {
  supabaseUrl: trimSlash(import.meta.env.VITE_SUPABASE_URL),
  supabaseAnonKey: (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim(),
  siteUrl: trimSlash(import.meta.env.VITE_SITE_URL),
  appEnv: import.meta.env.VITE_APP_ENV === 'staging' ? 'staging' : 'production',
  imageTransforms: import.meta.env.VITE_SUPABASE_IMAGE_TRANSFORMS === 'true',
} as const;

export const isSupabaseConfigured = env.supabaseUrl !== '' && env.supabaseAnonKey !== '';

/**
 * Address of one of the project's Edge Functions. They run in eu-west-1 (Ireland), next to the
 * database: faster, and visitor data is processed in the EU wherever the visitor is.
 */
export const functionUrl = (name: string) =>
  `${env.supabaseUrl}/functions/v1/${name}?forceFunctionRegion=eu-west-1`;
