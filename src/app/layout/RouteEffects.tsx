import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';

/** Scrolls to #anchor; pages load lazily, so the target may appear a moment later. */
function scrollToHash(hash: string) {
  const id = decodeURIComponent(hash.slice(1));
  let attempts = 0;
  const tryScroll = () => {
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView();
      return;
    }
    if (++attempts < 20) window.setTimeout(tryScroll, 100);
  };
  tryScroll();
}

/**
 * After client-side navigation: scroll to the top (or to #anchor) and move focus to the main
 * content, so keyboard and screen-reader users start reading the new page from its beginning.
 */
export function RouteEffects() {
  const { pathname, hash } = useLocation();
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      // A link straight to a section (e.g. /partner-with-us#inquiry) of a lazily loaded page.
      if (hash) scrollToHash(hash);
      return;
    }
    if (hash) {
      scrollToHash(hash);
      return;
    }
    window.scrollTo(0, 0);
    document.getElementById('main')?.focus({ preventScroll: true });
  }, [pathname, hash]);

  return null;
}
