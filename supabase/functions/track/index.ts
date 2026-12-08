/**
 * Visitor analytics: page views, engaged time and goals (a form sent), from the site's tracker,
 * which only runs after a visitor accepts analytics in the cookie banner.
 *
 * The visitor is identified by a hash of IP address and browser with the day's secret salt;
 * the address itself is never stored. Bots, automated browsers and browsers that send Global
 * Privacy Control or Do Not Track are not counted. Deployed without JWT verification: the site
 * sends beacons without a key, and the database checks and rate-limits every event.
 */
import {
  cleanText,
  clientAddress,
  dailyHash,
  isUuid,
  refusesTracking,
  rpc,
  serveBeacon,
} from '../_shared/collect.ts';
import { TIME_ZONE_COUNTRIES } from '../_shared/timezones.ts';

/** Crawlers, link previews, monitors and scripted or headless browsers. */
const BOTS =
  /bot|crawl|spider|slurp|archiver|preview|facebookexternalhit|embedly|quora|pinterest|vkshare|whatsapp|telegram|discord|skype|slack|w3c_validator|headless|phantom|puppeteer|playwright|selenium|lighthouse|pagespeed|gtmetrix|pingdom|uptime|monitor|curl|wget|python|httpclient|okhttp|java\/|go-http|node-fetch|undici|axios|postman|insomnia|scrapy|ahrefs|semrush|yandex|baidu|petal|bytespider/i;

const DEVICE_HINTS: Record<string, string> = { m: 'mobile', t: 'tablet', d: 'desktop' };

function deviceFromAgent(agent: string): string {
  if (/iPad|Tablet|PlayBook|Silk|Kindle|Android(?!.*Mobile)/i.test(agent)) return 'tablet';
  if (/Mobi|iPhone|iPod|Android|Windows Phone|Opera Mini/i.test(agent)) return 'mobile';
  return 'desktop';
}

function browserName(agent: string): string {
  if (/Edg(A|iOS)?\//.test(agent)) return 'Edge';
  if (/OPR\/|Opera/.test(agent)) return 'Opera';
  if (/SamsungBrowser\//.test(agent)) return 'Samsung Internet';
  if (/Firefox\/|FxiOS\//.test(agent)) return 'Firefox';
  if (/Chrome\/|CriOS\//.test(agent)) return 'Chrome';
  if (/Safari\//.test(agent)) return 'Safari';
  return 'Other';
}

function osName(agent: string): string {
  if (/iPhone|iPad|iPod/.test(agent)) return 'iOS';
  if (/Android/.test(agent)) return 'Android';
  if (/Windows/.test(agent)) return 'Windows';
  if (/CrOS/.test(agent)) return 'ChromeOS';
  if (/Mac OS X|Macintosh/.test(agent)) return 'macOS';
  if (/Linux/.test(agent)) return 'Linux';
  return 'Other';
}

/** Viewport width in buckets: phone, large phone, tablet, laptop, large screen. */
function screenBucket(width: unknown): string {
  if (typeof width !== 'number' || !Number.isFinite(width) || width <= 0) return '';
  if (width < 640) return 'xs';
  if (width < 768) return 'sm';
  if (width < 1024) return 'md';
  if (width < 1440) return 'lg';
  return 'xl';
}

/** A site path such as /agenda (no query or fragment), without a trailing slash. */
function cleanPath(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 300 || !value.startsWith('/')) return null;
  if (/[\s\u0000-\u001f?#]/.test(value)) return null;
  return value.replace(/\/+$/, '') || '/';
}

/** A host name such as instagram.com (no www.), or '' when it is not one. */
function cleanDomain(value: unknown): string {
  if (typeof value !== 'string') return '';
  const host = value
    .trim()
    .toLowerCase()
    .replace(/^www\./, '');
  return host.length <= 120 && /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host) ? host : '';
}

/**
 * The visitor's two-letter country: from the platform's proxy if it ever passes one, otherwise
 * from the browser's time zone. Edge Functions get no geolocation of the address, and sending
 * the address to a geolocation service would share it with another company.
 */
function country(request: Request, timeZone: unknown): string {
  const code = (request.headers.get('cf-ipcountry') ?? '').toUpperCase();
  if (/^[A-Z]{2}$/.test(code) && code !== 'XX' && code !== 'T1') return code;
  return typeof timeZone === 'string' ? (TIME_ZONE_COUNTRIES[timeZone] ?? '') : '';
}

/** Where the visit came from: the referring site and the campaign tags of its first page. */
function visitSource(body: Record<string, unknown>) {
  return {
    referrer_domain: cleanDomain(body.r),
    utm_source: cleanText(body.us, 120).toLowerCase(),
    utm_medium: cleanText(body.um, 120).toLowerCase(),
    utm_campaign: cleanText(body.uc, 120).toLowerCase(),
  };
}

async function record(event: Record<string, unknown>, address: string, agent: string) {
  const visitor_hash = await dailyHash(address, agent);
  await rpc('track_event', { payload: { ...event, visitor_hash } });
}

serveBeacon((body, request) => {
  const agent = request.headers.get('user-agent') ?? '';
  const address = clientAddress(request);
  if (!address || agent.length < 10 || BOTS.test(agent) || refusesTracking(request)) return;
  if (!isUuid(body.s)) return;

  // Page view: k, v (view id), s (session id), e (first page of the visit), p, t, r, us, um,
  // uc, w (viewport width), d (device hint), z (time zone).
  if (body.k === 'v') {
    const path = cleanPath(body.p);
    if (!path || path === '/admin' || path.startsWith('/admin/') || !isUuid(body.v)) return;
    return record(
      {
        kind: 'view',
        view_id: body.v,
        session_id: body.s,
        path,
        title: cleanText(body.t, 200),
        ...visitSource(body),
        country: country(request, body.z),
        device: DEVICE_HINTS[String(body.d)] ?? deviceFromAgent(agent),
        browser: browserName(agent),
        os: osName(agent),
        screen: screenBucket(body.w),
        is_entry: body.e === 1,
      },
      address,
      agent,
    );
  }

  // Engaged time of a page view so far: k, v, s, x (seconds).
  if (body.k === 'e') {
    const seconds = body.x;
    if (!isUuid(body.v) || typeof seconds !== 'number' || !Number.isInteger(seconds)) return;
    if (seconds < 1 || seconds > 86_400) return;
    return record(
      { kind: 'engagement', view_id: body.v, session_id: body.s, seconds },
      address,
      agent,
    );
  }

  // Goal (a form sent): k, n (registration | inquiry), s, and the visit's source.
  if (body.k === 'g' && (body.n === 'registration' || body.n === 'inquiry')) {
    return record(
      { kind: 'goal', name: body.n, session_id: body.s, ...visitSource(body) },
      address,
      agent,
    );
  }
});
