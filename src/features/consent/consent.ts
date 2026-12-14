import { sendBeacon } from '@/lib/beacon';
import { functionUrl, isSupabaseConfigured } from '@/lib/env';

/**
 * The visitor's cookie choice, kept in localStorage (strictly necessary) and applied at once
 * everywhere: in this tab, in other open tabs, and by the analytics tracker, which only loads
 * while analytics are allowed.
 */
export interface ConsentRecord {
  /** Random, the same for all of one browser's decisions: it groups them in the consent log. */
  id: string;
  /** Version of the cookie policy the choice was made under (event_settings). */
  version: number;
  /** When it was made (ISO). */
  at: string;
  analytics: boolean;
  externalMedia: boolean;
}

export type ConsentChoice = Pick<ConsentRecord, 'analytics' | 'externalMedia'>;
export type ConsentAction = 'accept_all' | 'reject_all' | 'custom' | 'withdraw';

const STORAGE_KEY = 'ysf:consent';
/** The analytics session id (sessionStorage), deleted as soon as analytics are refused. */
export const ANALYTICS_SESSION_KEY = 'ysf:analytics-session';

/**
 * The browser asks websites not to track (Global Privacy Control or Do Not Track): treated as
 * a refusal of analytics.
 */
export const privacySignal: boolean =
  typeof navigator !== 'undefined' &&
  ((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true ||
    navigator.doNotTrack === '1');

function read(): ConsentRecord | null {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (!value || typeof value !== 'object') return null;
    const { id, version, at, analytics, externalMedia } = value as Partial<ConsentRecord>;
    if (typeof id !== 'string' || typeof version !== 'number' || typeof at !== 'string') {
      return null;
    }
    return {
      id,
      version,
      at,
      analytics: analytics === true,
      externalMedia: externalMedia === true,
    };
  } catch {
    return null;
  }
}

/** A value that React components can subscribe to (useSyncExternalStore). */
function createStore<T>(initial: T) {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set(next: T) {
      value = next;
      for (const listener of listeners) listener();
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/** The stored choice, whatever its version or age (see isCurrent). */
export const consentStore = createStore<ConsentRecord | null>(read());

/** The cookie settings panel: never opened yet (its code not loaded), open or closed. */
export const settingsPanel = createStore<'unused' | 'open' | 'closed'>('unused');
export const openCookieSettings = () => settingsPanel.set('open');
export const closeCookieSettings = () => {
  if (settingsPanel.get() === 'open') settingsPanel.set('closed');
};

/**
 * The room the cookie banner takes at the bottom of the screen, as `--consent-height`: the
 * home hero keeps it free, so the banner never covers its Register button.
 */
export function setConsentHeight(pixels: number): void {
  document.documentElement.style.setProperty('--consent-height', `${pixels}px`);
}

if (typeof window !== 'undefined') {
  // A choice made in another tab applies here too.
  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY) consentStore.set(read());
  });
}

/** A stored choice still holds if it was made under this policy version, within `months`. */
export function isCurrent(
  record: ConsentRecord | null,
  version: number,
  months: number,
): record is ConsentRecord {
  if (!record || record.version !== version) return false;
  const expires = new Date(record.at);
  expires.setMonth(expires.getMonth() + months);
  return Date.now() < expires.getTime();
}

export function clearAnalyticsStorage(): void {
  try {
    sessionStorage.removeItem(ANALYTICS_SESSION_KEY);
  } catch {
    // Storage is blocked: there is nothing to delete.
  }
}

/** Stores a decision, applies it at once and records it in the anonymous consent log. */
export function saveConsent(choice: ConsentChoice, action: ConsentAction, version: number): void {
  const record: ConsentRecord = {
    id: consentStore.get()?.id ?? crypto.randomUUID(),
    version,
    at: new Date().toISOString(),
    ...choice,
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Storage is blocked: the choice still holds until the page is closed.
  }
  if (!record.analytics) clearAnalyticsStorage();
  consentStore.set(record);

  // The log gets the random id, the action, the choice and the policy version: nothing else.
  if (import.meta.env.PROD && isSupabaseConfigured) {
    sendBeacon(
      functionUrl('consent'),
      JSON.stringify({
        c: record.id,
        a: action,
        an: record.analytics,
        em: record.externalMedia,
        pv: record.version,
      }),
    );
  }
}
