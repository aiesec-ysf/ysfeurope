import { ArrowLeft, Mail, MailCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router';

import { cn } from '@/lib/cn';
import { isSupabaseConfigured } from '@/lib/env';
import { supabase } from '@/lib/supabase';
import { AdminLogo } from '../ui/AdminLogo';
import { Button } from '../ui/Button';
import { TextField } from '../ui/Field';
import { adminUrl, useAuth } from './context';
import { authErrorMessage } from './messages';

type Mode = 'link' | 'password';
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** Sign-in for the organising team: an email link (no password needed) or a password. */
export default function LoginPage() {
  const { state, linkError } = useAuth();
  const location = useLocation();
  const [mode, setMode] = useState<Mode>('link');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(linkError);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);

  // Already signed in: back to where they were going.
  if (state.status === 'staff') {
    const from = (location.state as { from?: string } | null)?.from;
    return <Navigate to={from && from.startsWith('/admin') ? from : '/admin'} replace />;
  }
  if (state.status === 'no-access' || state.status === 'error') {
    return <Navigate to="/admin" replace />;
  }

  const validEmail = EMAIL.test(email.trim());

  const sendLink = async () => {
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: adminUrl(), shouldCreateUser: true },
    });
    if (error) throw error;
    setSentTo(email.trim());
  };

  const signInWithPassword = async () => {
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) throw error;
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!validEmail) {
      setProblem('Enter the email address you were invited with.');
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      await (mode === 'link' ? sendLink() : signInWithPassword());
    } catch (error) {
      setProblem(authErrorMessage(error as Error));
    } finally {
      setBusy(false);
    }
  };

  const sendReset = async () => {
    if (!validEmail) {
      setProblem('Enter your email address first, then ask for a reset link.');
      return;
    }
    setBusy(true);
    setProblem(null);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: adminUrl('/set-password'),
    });
    setBusy(false);
    if (error) setProblem(authErrorMessage(error));
    else setResetSent(true);
  };

  return (
    <main className="grid min-h-svh place-items-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="border-a-border bg-a-surface shadow-a-card rounded-xl border p-6 sm:p-7">
          <AdminLogo className="h-9" />
          <h1 className="mt-6 text-xl font-semibold tracking-tight">Sign in</h1>
          <p className="text-a-muted mt-1">The admin panel of YouthSpeak Forum Europe.</p>

          {!isSupabaseConfigured ? (
            <p role="alert" className="bg-a-danger-soft text-a-danger mt-6 rounded-md p-3">
              Supabase is not configured for this build, so nobody can sign in.
            </p>
          ) : sentTo ? (
            <div className="mt-6" role="status">
              <span className="bg-a-accent-soft text-a-accent-text flex size-10 items-center justify-center rounded-full">
                <MailCheck aria-hidden="true" className="size-5" />
              </span>
              <p className="mt-3 font-medium">Check your inbox</p>
              <p className="text-a-muted mt-1">
                We sent a sign-in link to <strong className="text-a-text">{sentTo}</strong>. Open it
                on this device; it works once and expires within an hour.
              </p>
              <Button
                variant="ghost"
                size="sm"
                className="mt-4 -ml-2.5"
                onClick={() => setSentTo(null)}
              >
                Use another address
              </Button>
            </div>
          ) : (
            <>
              <div
                role="tablist"
                aria-label="How to sign in"
                className="bg-a-hover mt-6 grid grid-cols-2 rounded-lg p-1"
              >
                {(['link', 'password'] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    role="tab"
                    aria-selected={mode === value}
                    onClick={() => {
                      setMode(value);
                      setProblem(null);
                      setResetSent(false);
                    }}
                    className={cn(
                      'h-8 rounded-md text-[0.8125rem] font-medium transition-colors',
                      mode === value
                        ? 'bg-a-surface text-a-text shadow-a-card'
                        : 'text-a-muted hover:text-a-text',
                    )}
                  >
                    {value === 'link' ? 'Email link' : 'Password'}
                  </button>
                ))}
              </div>

              <form
                className="mt-5 space-y-4"
                noValidate
                onSubmit={(event) => void onSubmit(event)}
              >
                <TextField
                  label="Email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
                {mode === 'password' ? (
                  <TextField
                    label="Password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                ) : null}

                {problem ? (
                  <p role="alert" className="bg-a-danger-soft text-a-danger rounded-md p-3">
                    {problem}
                  </p>
                ) : null}
                {resetSent ? (
                  <p role="status" className="bg-a-accent-soft text-a-accent-text rounded-md p-3">
                    If this address is on the team, a link to set a new password is on its way.
                  </p>
                ) : null}

                <Button
                  type="submit"
                  variant="primary"
                  className="w-full"
                  disabled={busy || (mode === 'password' && !password)}
                  icon={
                    mode === 'link' ? <Mail aria-hidden="true" className="size-4" /> : undefined
                  }
                >
                  {busy ? 'One moment…' : mode === 'link' ? 'Email me a sign-in link' : 'Sign in'}
                </Button>
                {mode === 'password' ? (
                  <button
                    type="button"
                    onClick={() => void sendReset()}
                    className="text-a-accent-text text-[0.8125rem] font-medium hover:underline"
                  >
                    Forgot your password?
                  </button>
                ) : null}
              </form>
            </>
          )}
        </div>
        <p className="text-a-muted mt-4 text-center text-[0.8125rem]">
          Only people invited by an admin can sign in.
        </p>
        <Link
          to="/"
          className="text-a-muted hover:text-a-text mx-auto mt-2 flex w-fit items-center gap-1.5 text-[0.8125rem] font-medium"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Back to the website
        </Link>
      </div>
    </main>
  );
}
