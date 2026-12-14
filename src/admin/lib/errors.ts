/** Why a request failed, in words a person can act on. */
export function describeError(error: unknown): string {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error && 'message' in error
        ? String((error as { message: unknown }).message)
        : String(error ?? '');
  if (!navigator.onLine || /failed to fetch|network|load failed/i.test(message)) {
    return 'The server could not be reached. Check your connection; this loads again as soon as it is back.';
  }
  if (/jwt|token|not authenticated|42501|permission|organising team/i.test(message)) {
    return 'Your session may have expired, or your role does not allow this. Sign in again if it persists.';
  }
  return message || 'Something went wrong.';
}

/** Database errors in words: taken addresses, items still in use, values out of range. */
export function describeSaveError(error: unknown): string {
  const code = (error as { code?: string } | null)?.code;
  if (code === '23505')
    return 'Another item already uses this value (e.g. the profile address or the date). Choose another one.';
  if (code === '23503')
    return 'Other content still uses this item. Move or delete that first (e.g. the sessions of a track).';
  if (code === '23514') return 'One of the values is not allowed. Check the lengths and links.';
  return describeError(error);
}
