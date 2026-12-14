import { lazy, Suspense, type CSSProperties } from 'react';
import { Outlet } from 'react-router';
import { PageViewTracker } from '@/features/analytics/PageViewTracker';
import { CookieConsent } from '@/features/consent/CookieConsent';
import { useLiveContent } from '@/features/content/useLiveContent';
import { useT } from '@/features/content/useT';
import { isPreviewFrame } from '@/features/preview/isPreview';
import { useEventSettings } from '@/features/settings/useEventSettings';
import { Footer } from './Footer';
import { Header } from './Header';
import { RouteEffects } from './RouteEffects';

/** Height of the announcement strip above the menu, when one is switched on. */
const ANNOUNCEMENT_HEIGHT = '2.5rem';

/** Only inside the admin's preview frame: shows unsaved drafts on the real pages. */
const PreviewBridge = lazy(() => import('@/features/preview/PreviewBridge'));

/** Header, main content and footer shared by every public page. */
export function PublicLayout() {
  const t = useT();
  const { data: settings } = useEventSettings();
  useLiveContent();

  const announcement =
    settings?.announcement_enabled && settings.announcement_text.trim()
      ? { text: settings.announcement_text, link: settings.announcement_link }
      : null;
  // Page heroes add this to their top padding, so the strip never covers them.
  const style = {
    '--announcement-height': announcement ? ANNOUNCEMENT_HEIGHT : '0px',
  } as CSSProperties;

  return (
    <div style={style}>
      <a
        href="#main"
        className="sr-only z-[100] rounded-btn bg-primary px-4 py-3 font-semibold text-white focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
      >
        {t('a11y.skip_to_content')}
      </a>
      <Header announcement={announcement} />
      <main id="main" tabIndex={-1} className="outline-none">
        <Suspense fallback={<div className="min-h-svh bg-ink" />}>
          <Outlet />
          {/* After the page, inside its boundary: it runs once the page is shown. */}
          {isPreviewFrame ? null : <PageViewTracker />}
        </Suspense>
      </main>
      <Footer />
      <RouteEffects />
      {isPreviewFrame ? (
        <Suspense fallback={null}>
          <PreviewBridge />
        </Suspense>
      ) : (
        <CookieConsent />
      )}
    </div>
  );
}
