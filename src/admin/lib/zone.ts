function partsIn(date: Date, zone: string) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: zone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? '00';
  return {
    y: get('year'),
    m: get('month'),
    d: get('day'),
    h: get('hour'),
    min: get('minute'),
    s: get('second'),
  };
}

/** A moment as "YYYY-MM-DDTHH:MM" on the clock of `zone`, for a datetime-local input. */
export function toZonedInput(iso: string | null | undefined, zone: string): string {
  if (!iso) return '';
  const p = partsIn(new Date(iso), zone);
  return `${p.y}-${p.m}-${p.d}T${p.h}:${p.min}`;
}

/** "YYYY-MM-DDTHH:MM" on the clock of `zone` as a moment (ISO), or null when empty. */
export function fromZonedInput(local: string, zone: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(local);
  if (!match) return null;
  const [y, m, d, h, min] = match.slice(1).map(Number) as [number, number, number, number, number];
  const wall = Date.UTC(y, m - 1, d, h, min);
  const offset = (ms: number) => {
    const p = partsIn(new Date(ms), zone);
    return Date.UTC(+p.y, +p.m - 1, +p.d, +p.h, +p.min, +p.s) - ms;
  };
  // Twice, so a moment near a daylight-saving change lands on the right side of it.
  const first = wall - offset(wall);
  return new Date(wall - offset(first)).toISOString();
}
