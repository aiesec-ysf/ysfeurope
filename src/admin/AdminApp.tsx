import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router';
import { Logo } from '@/components/Logo';
import { SITE_NAME } from '@/content/seo';

/** TEMPORARY: the admin panel is built in Phase 5. This chunk is lazy-loaded and never part of the public bundle. */
export default function AdminApp() {
  return (
    <>
      <Helmet>
        <title>{`Admin · ${SITE_NAME}`}</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <main className="grid min-h-svh place-items-center bg-surface-alt px-4">
        <div className="w-full max-w-md rounded-card border border-line bg-white p-8 text-center">
          <Logo className="mx-auto" />
          <h1 className="mt-6 text-h3">Admin panel</h1>
          <p className="mt-2 text-muted">The admin panel is coming in the next build phase.</p>
          <Link
            to="/"
            className="mt-6 inline-flex min-h-11 items-center font-semibold text-primary hover:text-primary-dark"
          >
            Back to the website
          </Link>
        </div>
      </main>
    </>
  );
}
