import type { PostgrestError } from '@supabase/supabase-js';

/**
 * Why a submission failed, from the database's answer. The database is the authority: it
 * checks every field again, the age, the capacity, whether registration is open, and the
 * per-network rate limit.
 */
export type SubmitProblem =
  'closed' | 'full' | 'age' | 'rate_limited' | 'invalid' | 'network' | 'unknown';

export type SubmitResult = { ok: true } | { ok: false; problem: SubmitProblem };

export function classifySubmitError(
  error: Pick<PostgrestError, 'message' | 'code'>,
): SubmitProblem {
  const message = error.message ?? '';
  if (message.includes('rate_limited')) return 'rate_limited';
  if (message.includes('registration_full')) return 'full';
  if (message.includes('age_out_of_range')) return 'age';
  // Row Level Security refused the insert: registration has been closed.
  if (error.code === '42501') return 'closed';
  if (error.code === '23514' || error.code === '23502' || error.code === '22P02') return 'invalid';
  if (/fetch|network|load failed/i.test(message)) return 'network';
  return 'unknown';
}

/** Trimmed text, or '' for an empty optional field. */
export const clean = (value: string | undefined) => (value ?? '').trim();
