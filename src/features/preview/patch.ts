import type { ContentAgendaDay, ContentSession, SiteContent } from '@/lib/types';
import type { Draft, DraftTable } from './protocol';

type Item = { id: string } & Record<string, unknown>;

/** Tables shown as a plain list in the site content. */
const LISTS: Partial<Record<DraftTable, keyof SiteContent>> = {
  nav_links: 'nav',
  speakers: 'speakers',
  tracks: 'tracks',
  partners: 'partners',
  partnership_packages: 'packages',
  gallery_photos: 'gallery',
  faqs: 'faqs',
  key_figures: 'figures',
  testimonials: 'testimonials',
  hackathon_items: 'hackathon',
  cookie_items: 'cookies',
};

/** Puts a draft in a list: replaced in place, added at the end, or removed when hidden. */
function patchList<T extends { id: string }>(list: T[], row: Item): T[] {
  const index = list.findIndex((item) => item.id === row.id);
  if (row.is_published === false) return index < 0 ? list : list.filter((_, i) => i !== index);
  const next = [...list];
  if (index >= 0) next[index] = { ...list[index], ...row } as unknown as T;
  else next.push(row as unknown as T);
  return next;
}

const time = (value: unknown) =>
  typeof value === 'string' && value.length === 5 ? `${value}:00` : value;

function patchSession(days: ContentAgendaDay[], row: Item): ContentAgendaDay[] {
  const session = {
    ...row,
    start_time: time(row.start_time),
    end_time: row.end_time ? time(row.end_time) : null,
  } as unknown as ContentSession & { day_id?: string; is_published?: boolean };
  return days.map((day) => {
    const others = day.sessions.filter((item) => item.id !== row.id);
    if (day.id !== session.day_id || session.is_published === false) {
      return others.length === day.sessions.length ? day : { ...day, sessions: others };
    }
    const sessions = [...others, session].sort((a, b) => a.start_time.localeCompare(b.start_time));
    return { ...day, sessions };
  });
}

/** The site content as it will look once the drafts are saved. */
export function applyDrafts(content: SiteContent, drafts: Draft[]): SiteContent {
  const next = { ...content };
  for (const { table, row } of drafts) {
    const item = row as Item;
    if (table === 'event_settings') {
      next.settings = { ...next.settings, ...row };
    } else if (table === 'page_texts') {
      const texts = { ...next.texts };
      const key = String(row.key);
      if (row.is_published === false) delete texts[key];
      else texts[key] = { ...texts[key], ...(row as unknown as SiteContent['texts'][string]) };
      next.texts = texts;
    } else if (table === 'site_strings') {
      next.strings = { ...next.strings, [String(row.key)]: String(row.value ?? '') };
    } else if (table === 'agenda_days') {
      const sessions = next.agenda.find((day) => day.id === item.id)?.sessions ?? [];
      next.agenda = patchList(next.agenda, { ...item, sessions }).sort((a, b) =>
        a.day_date.localeCompare(b.day_date),
      );
    } else if (table === 'sessions') {
      next.agenda = patchSession(next.agenda, item);
    } else {
      const key = LISTS[table];
      if (key) {
        const lists = next as unknown as Record<string, Item[]>;
        lists[key] = patchList(lists[key] ?? [], item);
      }
    }
  }
  return next;
}
