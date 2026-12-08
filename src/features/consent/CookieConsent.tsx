import { lazy, Suspense, useEffect, useId, useLayoutEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router';
import { useT } from '@/features/content/useT';
import { cn } from '@/lib/cn';
import { openCookieSettings, privacySignal, saveConsent, setConsentHeight } from './consent';
import { consentButton, consentOutline, consentPrimary } from './styles';
import { useConsent, useCookieItems, useCookieSettingsPanel } from './useConsent';

const CookiePreferences = lazy(() => import('./CookiePreferences'));

/**
 * The cookie banner, and the settings panel it and the footer open. Shown until the visitor
 * chooses, again when the policy version changes or the choice is older than the re-prompt
 * period. It overlays the page and asks only about categories that exist: analytics, unless
 * the browser already refuses tracking, and external media once the admin lists some.
 *
 * While it is up, `--consent-height` holds the room it takes at the bottom of the screen; the
 * home hero keeps that room free, so the banner never covers its Register button where the
 * screen has space for both. The room is set before the page paints and, after a choice, kept
 * until the next page, so nothing moves.
 *
 * (No state is set while rendering here: in React 18 that can make useSyncExternalStore miss
 * later store changes.)
 */
export function CookieConsent() {
  const { record } = useConsent();
  const items = useCookieItems();
  // The panel's code loads the first time it is opened, then stays for focus return.
  const panel = useCookieSettingsPanel();
  const { pathname } = useLocation();

  const hasExternal = items.some((item) => item.category === 'external');
  const needsChoice = !record && (!privacySignal || hasExternal);

  // A new page without the banner starts without its room; the page where the visitor just
  // chose keeps it.
  const showingBanner = useRef(needsChoice);
  useLayoutEffect(() => {
    showingBanner.current = needsChoice;
  });
  useLayoutEffect(() => {
    if (!showingBanner.current) setConsentHeight(0);
  }, [pathname]);

  return (
    <>
      {needsChoice ? <Banner hasExternal={hasExternal} /> : null}
      {panel !== 'unused' ? (
        <Suspense fallback={null}>
          <CookiePreferences open={panel === 'open'} />
        </Suspense>
      ) : null}
    </>
  );
}

function Banner({ hasExternal }: { hasExternal: boolean }) {
  const t = useT();
  const { version } = useConsent();
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const bodyId = useId();
  const [before = '', after] = t('cookies.banner.body').split('{cookie_policy}');

  // Its room, measured before the first paint, then whenever the text or the screen changes.
  useLayoutEffect(() => {
    const banner = ref.current;
    if (!banner) return;
    const report = () =>
      setConsentHeight(banner.offsetHeight + parseFloat(getComputedStyle(banner).bottom || '0'));
    report();
    const observer = new ResizeObserver(report);
    observer.observe(banner);
    return () => observer.disconnect();
  }, []);

  // Screen readers announce the banner and keyboard users reach its buttons first.
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, []);

  const choose = (accept: boolean) => {
    // Focus would be lost with the banner: start again from the page's content.
    document.getElementById('main')?.focus({ preventScroll: true });
    saveConsent(
      { analytics: accept && !privacySignal, externalMedia: accept && hasExternal },
      accept ? 'accept_all' : 'reject_all',
      version,
    );
  };

  return (
    <div
      ref={ref}
      role="dialog"
      aria-labelledby={titleId}
      aria-describedby={bodyId}
      tabIndex={-1}
      className={cn(
        // A sheet on phones, a slim bar on tablets (text beside the buttons), a card from lg.
        'fixed inset-x-0 bottom-0 z-[60] outline-none lg:inset-x-auto lg:bottom-4 lg:left-4 lg:w-[34rem]',
        'motion-safe:animate-[consent-in_400ms_cubic-bezier(0.22,1,0.36,1)]',
      )}
    >
      <div className="rounded-t-card border-t border-line bg-white px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-ink shadow-[0_-12px_40px_-18px_rgb(10_14_20/0.35)] sm:flex sm:items-center sm:gap-6 sm:px-6 sm:pt-4 sm:pb-[max(1rem,env(safe-area-inset-bottom))] lg:block lg:rounded-card lg:border lg:p-5 dark:border-white/15 dark:bg-ink dark:text-white">
        <div className="sm:min-w-0 sm:flex-1">
          {/* Below lg the banner stays small: the title is for screen readers there. */}
          <h2 id={titleId} className="max-lg:sr-only lg:mb-1 lg:text-base lg:font-semibold">
            {t('cookies.banner.title')}
          </h2>
          <p
            id={bodyId}
            className="text-[0.8125rem] leading-5 text-muted sm:text-sm lg:leading-relaxed dark:text-white/75"
          >
            {before}
            {after !== undefined ? (
              <>
                <Link
                  to="/cookies"
                  className="font-semibold text-primary-dark underline underline-offset-4 hover:text-primary dark:text-primary-light"
                >
                  {t('cookies.policy_link')}
                </Link>
                {after}
              </>
            ) : null}
          </p>
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2 sm:mt-0 sm:w-[24rem] sm:shrink-0 lg:mt-3 lg:w-auto">
          <button
            type="button"
            onClick={() => choose(true)}
            className={cn(consentButton, consentPrimary)}
          >
            {t('cookies.banner.accept_all')}
          </button>
          <button
            type="button"
            onClick={() => choose(false)}
            className={cn(consentButton, consentPrimary)}
          >
            {t('cookies.banner.reject_all')}
          </button>
          <button
            type="button"
            onClick={openCookieSettings}
            className={cn(consentButton, consentOutline)}
          >
            {t('cookies.banner.customize')}
          </button>
        </div>
      </div>
    </div>
  );
}
