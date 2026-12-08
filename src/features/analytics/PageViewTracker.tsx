import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { useConsent } from '@/features/consent/useConsent';
import { loadTracker, stopTracker, trackingPossible } from './analytics';

/**
 * Sends a page view on every route change while the visitor allows analytics, and stops the
 * tracker the moment they withdraw. Place it after the page inside its Suspense boundary: it
 * then runs once the page is shown.
 */
export function PageViewTracker() {
  const { analytics } = useConsent();
  const { pathname } = useLocation();
  const enabled = analytics && trackingPossible();

  useEffect(() => {
    if (!enabled) {
      stopTracker();
      return;
    }
    let cancelled = false;
    // A short wait lets the page set its title (in the next frame) and skips redirects.
    const timer = setTimeout(() => {
      void loadTracker().then((tracker) => {
        if (!cancelled) tracker.pageView(pathname);
      });
    }, 150);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [enabled, pathname]);

  return null;
}
