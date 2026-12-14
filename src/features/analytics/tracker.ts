import { ANALYTICS_SESSION_KEY } from '@/features/consent/consent';
import { sendBeacon } from '@/lib/beacon';
import { functionUrl } from '@/lib/env';

/**
 * Visitor analytics. This module is only loaded after the visitor accepts analytics, and
 * `stop()` runs as soon as they withdraw. It sends page views, engaged time and goals (a form
 * sent) to the `track` Edge Function. No cookies: a random visit id lives in sessionStorage
 * and disappears with the tab.
 */
const ENDPOINT = functionUrl('track');
/** A visit ends after 30 minutes without a page view. */
const VISIT_TIMEOUT_MS = 30 * 60 * 1000;
const MAX_ENGAGED_SECONDS = 3600;

interface Visit {
  id: string;
  /** Time of its last page view (ms). */
  last: number;
  /** Where it came from: referring host and campaign tags (utm_*) of its first page. */
  r: string;
  us: string;
  um: string;
  uc: string;
}

interface View {
  id: string;
  visit: string;
  engagedMs: number;
  visibleSince: number | null;
  /** Engaged seconds already reported. */
  sent: number;
}

let active = false;
/** The page was just loaded, so its referrer and campaign tags describe how the visit began. */
let firstView = true;
let view: View | null = null;

const send = (data: Record<string, unknown>) => sendBeacon(ENDPOINT, JSON.stringify(data));

function storedVisit(): Visit | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(ANALYTICS_SESSION_KEY) ?? 'null') as Visit;
    return value && typeof value.id === 'string' ? value : null;
  } catch {
    return null;
  }
}

/** The current visit, or a new one after 30 idle minutes or when the page came from elsewhere. */
function currentVisit(now: number): { visit: Visit; isNew: boolean } {
  let referrer = '';
  if (firstView && document.referrer) {
    try {
      const host = new URL(document.referrer).hostname;
      if (host !== location.hostname) referrer = host;
    } catch {
      // Not a URL.
    }
  }
  const params = new URLSearchParams(firstView ? location.search : '');
  const source = {
    r: referrer,
    us: params.get('utm_source') ?? '',
    um: params.get('utm_medium') ?? '',
    uc: params.get('utm_campaign') ?? '',
  };
  const stored = storedVisit();
  const newSource =
    Object.values(source).some(Boolean) &&
    (!stored || (['r', 'us', 'um', 'uc'] as const).some((key) => stored[key] !== source[key]));
  const isNew = !stored || now - stored.last > VISIT_TIMEOUT_MS || newSource;
  const visit = isNew
    ? { id: crypto.randomUUID(), last: now, ...source }
    : { ...stored, last: now };
  try {
    sessionStorage.setItem(ANALYTICS_SESSION_KEY, JSON.stringify(visit));
  } catch {
    // Storage blocked: the visit lasts as long as the page.
  }
  return { visit, isNew };
}

function engagedSeconds(): number {
  if (!view) return 0;
  const visible = view.visibleSince === null ? 0 : Date.now() - view.visibleSince;
  return Math.min(Math.round((view.engagedMs + visible) / 1000), MAX_ENGAGED_SECONDS);
}

/** Reports how long the current page has been looked at, if that grew. */
function reportEngagement() {
  if (!view) return;
  const seconds = engagedSeconds();
  if (seconds >= 1 && seconds > view.sent) {
    view.sent = seconds;
    send({ k: 'e', v: view.id, s: view.visit, x: seconds });
  }
}

function onVisibilityChange() {
  if (!view) return;
  if (document.visibilityState === 'hidden') {
    if (view.visibleSince !== null) {
      view.engagedMs += Date.now() - view.visibleSince;
      view.visibleSince = null;
    }
    reportEngagement();
  } else if (view.visibleSince === null) {
    view.visibleSince = Date.now();
  }
}

/** A page of the site was opened (path without the site's base, e.g. /agenda). */
export function pageView(path: string): void {
  if (!active) {
    active = true;
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', reportEngagement);
  }
  reportEngagement();
  const now = Date.now();
  const { visit, isNew } = currentVisit(now);
  firstView = false;
  view = {
    id: crypto.randomUUID(),
    visit: visit.id,
    engagedMs: 0,
    visibleSince: document.visibilityState === 'visible' ? now : null,
    sent: 0,
  };
  const coarse = matchMedia('(pointer: coarse)').matches;
  send({
    k: 'v',
    v: view.id,
    s: visit.id,
    e: isNew ? 1 : 0,
    p: path,
    t: document.title,
    r: visit.r,
    us: visit.us,
    um: visit.um,
    uc: visit.uc,
    w: innerWidth,
    // Device: touch screens under 600 px are phones, larger ones tablets.
    d: coarse ? (Math.min(screen.width, screen.height) < 600 ? 'm' : 't') : 'd',
    z: Intl.DateTimeFormat().resolvedOptions().timeZone,
  });
}

/** A form was sent: counts it for the conversion funnel, never who sent it. */
export function goal(name: 'registration' | 'inquiry'): void {
  const visit = active ? storedVisit() : null;
  if (!visit) return;
  send({ k: 'g', n: name, s: visit.id, r: visit.r, us: visit.us, um: visit.um, uc: visit.uc });
}

/** Analytics were refused: nothing more is sent and the visit id is deleted. */
export function stop(): void {
  if (!active) return;
  active = false;
  view = null;
  document.removeEventListener('visibilitychange', onVisibilityChange);
  window.removeEventListener('pagehide', reportEngagement);
  try {
    sessionStorage.removeItem(ANALYTICS_SESSION_KEY);
  } catch {
    // Nothing stored.
  }
}
