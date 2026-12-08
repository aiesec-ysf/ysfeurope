import { useSyncExternalStore } from 'react';
import { useContent } from '@/features/content/useContent';
import { useEventSettings } from '@/features/settings/useEventSettings';
import type { CookieItem, SiteContent } from '@/lib/types';
import { consentStore, isCurrent, privacySignal, settingsPanel } from './consent';

/**
 * The visitor's cookie choice, if it still holds: made under the current policy version and
 * within the re-prompt period (both set in the admin). `analytics` is what the tracker obeys.
 */
export function useConsent() {
  const stored = useSyncExternalStore(consentStore.subscribe, consentStore.get, () => null);
  const { data: settings } = useEventSettings();
  const version = settings?.consent_policy_version ?? 1;
  const months = settings?.consent_reprompt_months ?? 6;
  const record = isCurrent(stored, version, months) ? stored : null;
  return {
    record,
    version,
    months,
    analytics: !privacySignal && record?.analytics === true,
    externalMedia: record?.externalMedia === true,
  };
}

/** The cookie settings panel: 'unused' until first opened, then 'open' or 'closed'. */
export function useCookieSettingsPanel() {
  return useSyncExternalStore(settingsPanel.subscribe, settingsPanel.get, () => 'unused' as const);
}

const selectCookies = (content: SiteContent) => content.cookies;
const NO_ITEMS: CookieItem[] = [];

/** What the site stores in the browser, as listed in the banner and the cookie policy. */
export function useCookieItems(): CookieItem[] {
  return useContent(selectCookies).data ?? NO_ITEMS;
}
