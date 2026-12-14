import { LogOut, ShieldOff } from 'lucide-react';
import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { AdminLogo } from '../ui/AdminLogo';
import { Button } from '../ui/Button';
import { Skeleton } from '../ui/Skeleton';
import { StateMessage } from '../ui/StateMessage';
import { describeError } from '../lib/errors';
import { useAuth } from './context';

/** While the session and role load: the shell's outline, never a spinner. */
export function AdminSplash() {
  return (
    <div className="flex min-h-svh" aria-busy="true" aria-label="Loading the admin">
      <div className="border-a-border bg-a-surface hidden w-60 shrink-0 border-r p-4 lg:block">
        <AdminLogo className="h-8" alt="" />
        <div className="mt-8 space-y-3">
          {Array.from({ length: 8 }, (_, index) => (
            <Skeleton key={index} className="h-4 w-3/4" />
          ))}
        </div>
      </div>
      <div className="flex-1 p-6">
        <Skeleton className="h-7 w-48" />
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-24" />
          ))}
        </div>
      </div>
    </div>
  );
}

function CenteredCard({ children }: { children: ReactNode }) {
  return (
    <main className="grid min-h-svh place-items-center px-4 py-10">
      <div className="border-a-border bg-a-surface shadow-a-card w-full max-w-sm rounded-xl border p-6 sm:p-7">
        <AdminLogo className="h-9" />
        {children}
      </div>
    </main>
  );
}

/**
 * The gate in front of every admin screen: signed out → the login page; signed in without a
 * role → a friendly "no access" screen; on the team → the admin.
 */
export function RequireStaff({ children }: { children: ReactNode }) {
  const { state, signOut } = useAuth();
  const location = useLocation();

  switch (state.status) {
    case 'loading':
      return <AdminSplash />;
    case 'signed-out':
      return (
        <Navigate
          to="/admin/login"
          replace
          state={{ from: `${location.pathname}${location.search}` }}
        />
      );
    case 'error':
      return (
        <CenteredCard>
          <StateMessage
            tone="error"
            title="Your access could not be checked"
            description={describeError(state.error)}
            onRetry={state.retry}
            action={
              <Button size="sm" variant="ghost" onClick={() => void signOut()}>
                Sign out
              </Button>
            }
          />
        </CenteredCard>
      );
    case 'no-access':
      return (
        <CenteredCard>
          <span className="bg-a-warning-soft text-a-warning mt-6 flex size-10 items-center justify-center rounded-full">
            <ShieldOff aria-hidden="true" className="size-5" />
          </span>
          <h1 className="mt-3 text-lg font-semibold">No access to the admin</h1>
          <p className="text-a-muted mt-1">
            You are signed in as <strong className="text-a-text">{state.user.email}</strong>, but
            this account is not on the organising team. Ask an admin to invite this address, then
            sign in again.
          </p>
          <Button
            className="mt-5"
            icon={<LogOut aria-hidden="true" className="size-4" />}
            onClick={() => void signOut()}
          >
            Sign out
          </Button>
        </CenteredCard>
      );
    case 'staff':
      return children;
  }
}
