/**
 * Date and time formatting. Always pass an explicit locale and time zone, so the output is
 * identical in the prerender (build server) and in the visitor's browser.
 */
const LOCALE = 'en-GB';

/** "13–14 March 2027" (or "13 March 2027" for a single day). */
export function formatDateRange(
  startsAt: string | null,
  endsAt: string | null,
  timeZone: string,
): string {
  if (!startsAt) return '';
  const start = new Date(startsAt);
  const formatter = new Intl.DateTimeFormat(LOCALE, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone,
  });
  if (!endsAt) return formatter.format(start);
  return formatter.formatRange(start, new Date(endsAt));
}

/** "09:00" in the event's time zone. */
export function formatClock(isoDate: string | null, timeZone: string): string {
  if (!isoDate) return '';
  return new Intl.DateTimeFormat(LOCALE, { hour: '2-digit', minute: '2-digit', timeZone }).format(
    new Date(isoDate),
  );
}

/** "Saturday 13 March" for an agenda day stored as YYYY-MM-DD. */
export function formatDay(
  dayDate: string,
  options: { weekday?: boolean } = { weekday: true },
): string {
  const [year, month, day] = dayDate.split('-').map(Number);
  const date = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1));
  return new Intl.DateTimeFormat(LOCALE, {
    weekday: options.weekday ? 'long' : undefined,
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(date);
}

/** "09:15" from a Postgres time value such as "09:15:00". */
export function formatTime(time: string | null): string {
  return time ? time.slice(0, 5) : '';
}

/** "09:15–09:45" */
export function formatTimeRange(start: string, end: string | null): string {
  return end ? `${formatTime(start)}–${formatTime(end)}` : formatTime(start);
}

/** "2027-04-23": the calendar day of an instant in a time zone. */
export function isoDayInZone(isoDate: string, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone,
  }).format(new Date(isoDate));
}
