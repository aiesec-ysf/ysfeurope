/** Numbers, dates and labels for the admin. Dates use the event's time zone. */

export const DEFAULT_ZONE = 'Europe/Brussels';

const numbers = new Intl.NumberFormat('en-GB');
export const formatNumber = (value: number) => numbers.format(value);

/** "42%" (no decimals), or "–" when there is nothing to divide by. */
export function formatPercent(part: number, whole: number): string {
  if (!whole) return '–';
  return `${Math.round((part / whole) * 100)}%`;
}

/** "4 Dec" for a YYYY-MM-DD day. */
export function formatDay(day: string): string {
  const [year = 0, month = 1, date = 1] = day.split('-').map(Number);
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month - 1, date)));
}

/** "4 Dec 2026, 18:36" in the event's time zone. */
export function formatDateTime(iso: string, zone = DEFAULT_ZONE): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: zone,
  }).format(new Date(iso));
}

/** "just now", "5 min ago", "3 h ago", "yesterday", or the date. */
export function timeAgo(iso: string, now = Date.now()): string {
  const seconds = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (seconds < 45) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  if (hours < 48) return 'yesterday';
  return formatDateTime(iso).replace(/, \d{2}:\d{2}$/, '');
}

/** YYYY-MM-DD of a moment in the event's time zone. */
export function dayInZone(date: Date, zone = DEFAULT_ZONE): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: zone }).format(date);
}

/** The day `count` days after `day` (YYYY-MM-DD; negative goes back). */
export function addDays(day: string, count: number): string {
  const [year = 0, month = 1, date = 1] = day.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, date + count)).toISOString().slice(0, 10);
}

let regions: Intl.DisplayNames | null = null;

/** "Belgium" for "BE". */
export function countryName(code: string): string {
  try {
    regions ??= new Intl.DisplayNames(['en'], { type: 'region' });
    return regions.of(code) ?? code;
  } catch {
    return code;
  }
}

/** Form values as people read them: "young_professional" → "Young professional". */
export function humanize(value: string): string {
  const text = value.replace(/_/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}
