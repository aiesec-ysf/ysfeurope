import type { AuthError } from '@supabase/supabase-js';

/** A sign-in problem in words that say what to do next. */
export function authErrorMessage(error: AuthError | Error): string {
  const message = error.message || '';
  const code = 'code' in error ? String(error.code ?? '') : '';
  const status = 'status' in error ? Number(error.status) : 0;

  if (/invalid login credentials/i.test(message) || code === 'invalid_credentials') {
    return 'That email and password do not match. No password yet? Use an email link instead.';
  }
  if (/email not confirmed/i.test(message) || code === 'email_not_confirmed') {
    return 'This address is not confirmed yet. Sign in with an email link instead.';
  }
  if (
    /database error saving new user|signups not allowed|invitation/i.test(message) ||
    code === 'signup_disabled' ||
    code === 'otp_disabled'
  ) {
    return 'This address is not on the organising team’s list. Ask an admin to invite you.';
  }
  if (code === 'email_address_not_authorized' || /not authorized/i.test(message)) {
    return 'Supabase’s built-in email only sends to members of your Supabase organisation. Add this address there, or connect an email service (SMTP) in Supabase. A password works without email.';
  }
  if (status === 429 || /rate limit/i.test(message) || code.includes('rate_limit')) {
    return 'Too many emails were sent just now. Wait a minute, then try again.';
  }
  if (/only request this after/i.test(message)) {
    return message.replace('For security purposes, you', 'You');
  }
  if (/fetch|network/i.test(message) || status === 0) {
    return 'The server could not be reached. Check your connection and try again.';
  }
  return message || 'Signing in did not work. Try again.';
}
