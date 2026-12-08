import type { ImageAsset } from '@/lib/types';
import type { FieldDef, Row } from './types';

export const isWebUrl = (value: string) => {
  if (!/^https?:\/\/[^\s/$.?#][^\s]*\.[^\s]+$/i.test(value)) return false;
  try {
    return Boolean(new URL(value).hostname);
  } catch {
    return false;
  }
};

/** A page of the site, a full address, or an email link. */
export const isLink = (value: string) =>
  /^\/(?!\/)\S*$/.test(value) ||
  /^#\S+$/.test(value) ||
  /^mailto:\S+@\S+$/i.test(value) ||
  isWebUrl(value);

export const isEmail = (value: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value);

export function slugify(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

const isEmpty = (value: unknown) =>
  value == null || value === '' || (Array.isArray(value) && value.length === 0);

/** One field's problem, or null. */
export function checkField(field: FieldDef, value: unknown): string | null {
  if (field.required && isEmpty(value)) {
    return field.type === 'image' ? 'Add an image.' : 'This is required.';
  }
  if (isEmpty(value)) return null;
  const text = typeof value === 'string' ? value.trim() : '';
  if (field.max && typeof value === 'string' && value.length > field.max) {
    return `At most ${field.max} characters (now ${value.length}).`;
  }
  switch (field.type) {
    case 'url':
      return isWebUrl(text) ? null : 'Enter a full address, starting with https://';
    case 'link':
      return isLink(text)
        ? null
        : 'Enter a page of the site (/agenda) or a full address (https://…).';
    case 'email':
      return isEmail(text) ? null : 'Enter an email address like name@example.org.';
    case 'slug':
      return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(text)
        ? null
        : 'Use lowercase letters, numbers and single dashes.';
    case 'number': {
      const number = Number(value);
      if (!Number.isInteger(number)) return 'Enter a whole number.';
      if (field.min !== undefined && number < field.min) return `At least ${field.min}.`;
      if (field.max !== undefined && number > field.max) return `At most ${field.max}.`;
      return null;
    }
    case 'image':
      return (value as ImageAsset).alt?.trim()
        ? null
        : 'Describe the image for people who cannot see it.';
    case 'list': {
      const items = value as string[];
      if (items.length > 20) return 'At most 20 lines.';
      return items.some((item) => item.length > (field.max ?? 200))
        ? `Each line at most ${field.max ?? 200} characters.`
        : null;
    }
    default:
      return null;
  }
}

/** Every field's problem: field name → message. */
export function validate(
  fields: FieldDef[],
  row: Row,
  check?: (row: Row) => Record<string, string>,
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const field of fields) {
    const problem = checkField(field, row[field.name]);
    if (problem) errors[field.name] = problem;
  }
  return { ...(check?.(row) ?? {}), ...errors };
}

/** Same field values (ignores timestamps and other columns). */
export function sameValues(fields: FieldDef[], a: Row, b: Row): boolean {
  return (
    a.is_published === b.is_published &&
    fields.every(
      (field) => JSON.stringify(a[field.name] ?? null) === JSON.stringify(b[field.name] ?? null),
    )
  );
}

/** Moves focus to the first field with a problem. */
export function focusFirstError(errors: Record<string, string>) {
  const first = Object.keys(errors)[0];
  if (!first) return;
  const element = document.querySelector<HTMLElement>(
    `[data-field="${first}"] :is(input, textarea, select, button)`,
  );
  element?.focus();
  element?.scrollIntoView({ block: 'center', behavior: 'smooth' });
}
