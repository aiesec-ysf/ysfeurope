/**
 * Shared by the `track` and `consent` Edge Functions (Deno): reading a beacon, hashing the
 * client with the day's secret salt, and calling the database with the service key.
 *
 * The visitor's IP address is only used here, in memory, to make a hash. It is never stored,
 * logged or sent on. The salt changes every day (UTC) and is deleted after two days, so a hash
 * cannot be traced back or linked to another day's.
 */

declare const EdgeRuntime: { waitUntil(promise: Promise<unknown>): void };

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';

/** Beacons are a few hundred bytes; anything much larger is not ours. */
const MAX_BODY_LENGTH = 2048;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'content-type',
};

/** Headers for the Data API with the project's secret key (or the legacy service-role key). */
function serviceHeaders(): Record<string, string> {
  const secretKeys = Deno.env.get('SUPABASE_SECRET_KEYS');
  if (secretKeys) {
    try {
      const key = (JSON.parse(secretKeys) as Record<string, string>).default;
      // Secret keys go in the apikey header only: they are not JWTs.
      if (key) return { apikey: key };
    } catch {
      // Use the legacy key below.
    }
  }
  const legacy = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  return { apikey: legacy, Authorization: `Bearer ${legacy}` };
}

/** Calls a database function as the service role. */
export async function rpc(name: string, args: Record<string, unknown>): Promise<unknown> {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { ...serviceHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`${name} failed with ${response.status}: ${text.slice(0, 300)}`);
  }
  return text ? JSON.parse(text) : null;
}

let salt: { day: string; key: CryptoKey } | null = null;

/** Today's salt as an HMAC key, fetched once a day per function instance. */
async function saltKey(): Promise<CryptoKey> {
  const today = new Date().toISOString().slice(0, 10);
  if (salt && salt.day === today) return salt.key;
  const result = (await rpc('track_salt', {})) as { day: string; salt: string };
  const bytes = new Uint8Array(
    (result.salt.match(/[0-9a-f]{2}/g) ?? []).map((pair) => parseInt(pair, 16)),
  );
  const key = await crypto.subtle.importKey(
    'raw',
    bytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  salt = { day: result.day, key };
  return key;
}

/** HMAC-SHA-256 of the parts with today's salt, in hex. */
export async function dailyHash(...parts: string[]): Promise<string> {
  const signature = await crypto.subtle.sign(
    'HMAC',
    await saltKey(),
    new TextEncoder().encode(parts.join('\n')),
  );
  return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, '0')).join(
    '',
  );
}

/** The visitor's IP address, as given by the platform's proxy. */
export function clientAddress(request: Request): string {
  return (
    request.headers.get('cf-connecting-ip') ??
    request.headers.get('x-forwarded-for')?.split(',')[0] ??
    ''
  ).trim();
}

/** The browser asks not to be tracked (Global Privacy Control or Do Not Track). */
export function refusesTracking(request: Request): boolean {
  return request.headers.get('sec-gpc') === '1' || request.headers.get('dnt') === '1';
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const isUuid = (value: unknown): value is string =>
  typeof value === 'string' && UUID.test(value);

/** Text without control characters or repeated spaces, cut to `max` characters. */
export function cleanText(value: unknown, max: number): string {
  if (typeof value !== 'string') return '';
  const text = value
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return Array.from(text).slice(0, max).join('');
}

type Body = Record<string, unknown>;

/**
 * Serves a beacon endpoint: reads the JSON body, answers 204 at once, and lets `handle` finish
 * in the background. Invalid requests get the same 204, so probing learns nothing.
 */
export function serveBeacon(handle: (body: Body, request: Request) => Promise<void> | undefined) {
  Deno.serve(async (request) => {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (request.method !== 'POST') return new Response(null, { status: 405, headers: CORS });
    try {
      const text = await request.text();
      if (text.length <= MAX_BODY_LENGTH) {
        const body: unknown = JSON.parse(text);
        if (body && typeof body === 'object' && !Array.isArray(body)) {
          const work = handle(body as Body, request);
          if (work) {
            EdgeRuntime.waitUntil(
              work.catch((error: unknown) => console.error(String(error).slice(0, 300))),
            );
          }
        }
      }
    } catch {
      // Not JSON: ignore it.
    }
    return new Response(null, { status: 204, headers: CORS });
  });
}
