/**
 * Messages between the admin's editors and the site shown in their preview frame (same
 * origin). The frame shows the real site with the editor's unsaved drafts applied on top.
 */
export type DraftTable =
  | 'event_settings'
  | 'page_texts'
  | 'site_strings'
  | 'nav_links'
  | 'speakers'
  | 'tracks'
  | 'agenda_days'
  | 'sessions'
  | 'partners'
  | 'partnership_packages'
  | 'gallery_photos'
  | 'faqs'
  | 'key_figures'
  | 'testimonials'
  | 'hackathon_items'
  | 'cookie_items';

export interface Draft {
  table: DraftTable;
  row: Record<string, unknown>;
}

/** Something on the page the editor can jump to, found by the texts it shows. */
export interface PreviewTarget {
  id: string;
  texts: string[];
}

export type ToPreview =
  | { type: 'ysf:drafts'; drafts: Draft[] }
  | { type: 'ysf:navigate'; path: string }
  | { type: 'ysf:targets'; targets: PreviewTarget[] }
  | { type: 'ysf:show'; id: string };

export type FromPreview = { type: 'ysf:ready'; path: string } | { type: 'ysf:pick'; id: string };

/** Lowercase, without the formatting marks of admin text, spaces collapsed. */
export function normaliseText(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*#_`>]/g, '')
    .replace(/^\s*-\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}
