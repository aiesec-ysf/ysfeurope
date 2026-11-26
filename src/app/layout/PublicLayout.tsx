import { Suspense } from 'react';
import { Outlet } from 'react-router';
import { UI } from '@/content/ui';
import { Footer } from './Footer';
import { Header } from './Header';
import { RouteEffects } from './RouteEffects';

/** Header, main content and footer shared by every public page. */
export function PublicLayout() {
  return (
    <>
      <a
        href="#main"
        className="sr-only z-[100] rounded-btn bg-primary px-4 py-3 font-semibold text-white focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
      >
        {UI.skipToContent}
      </a>
      <Header />
      <main id="main" tabIndex={-1} className="outline-none">
        <Suspense fallback={<div className="min-h-svh bg-ink" />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <RouteEffects />
    </>
  );
}
