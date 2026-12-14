import { Link, useNavigate } from 'react-router';
import { AdminLogo } from '../ui/AdminLogo';
import { AdminSplash } from './RequireStaff';
import { useAuth } from './context';
import { PasswordForm } from './PasswordForm';

/** Where a password reset link lands: the link signs the person in, then they choose a password. */
export default function SetPasswordPage() {
  const { state } = useAuth();
  const navigate = useNavigate();

  if (state.status === 'loading') return <AdminSplash />;

  return (
    <main className="grid min-h-svh place-items-center px-4 py-10">
      <div className="border-a-border bg-a-surface shadow-a-card w-full max-w-sm rounded-xl border p-6 sm:p-7">
        <AdminLogo className="h-9" />
        {state.status === 'signed-out' ? (
          <>
            <h1 className="mt-6 text-xl font-semibold tracking-tight">This link has expired</h1>
            <p className="text-a-muted mt-1">
              Reset links work once and for an hour. Ask for a new one on the sign-in page.
            </p>
            <Link
              to="/admin/login"
              className="text-a-accent-text mt-5 inline-flex font-medium hover:underline"
            >
              Go to sign in
            </Link>
          </>
        ) : (
          <>
            <h1 className="mt-6 text-xl font-semibold tracking-tight">Choose a new password</h1>
            <p className="text-a-muted mt-1 mb-5">For {state.user.email}.</p>
            <PasswordForm onDone={() => void navigate('/admin', { replace: true })} />
          </>
        )}
      </div>
    </main>
  );
}
