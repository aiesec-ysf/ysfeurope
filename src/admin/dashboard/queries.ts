import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

export type RegistrationStatus = 'pending' | 'accepted' | 'waitlisted' | 'rejected' | 'checked_in';
export type BreakdownField =
  'countries' | 'occupations' | 'participation' | 'heard_from' | 'organisations';

export interface RegistrationStats {
  total: number;
  today: number;
  last_7_days: number;
  /** Pending, accepted and checked in: the places that count against the capacity. */
  places_taken: number;
  capacity: number | null;
  /** Today in the event's time zone (YYYY-MM-DD). */
  today_date: string;
  by_status: Partial<Record<RegistrationStatus, number>>;
  per_day: { day: string; count: number }[];
  breakdowns: Partial<Record<BreakdownField, { value: string; count: number }[]>>;
}

/** Registration counts, worked out in the database (staff only). */
export function useRegistrationStats() {
  return useQuery({
    queryKey: ['admin', 'registration-stats'],
    staleTime: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_registration_stats');
      if (error) throw error;
      return data as unknown as RegistrationStats;
    },
  });
}

export interface VisitTotals {
  views: number;
  visitors: number;
  sessions: number;
  bounces: number;
  engaged_seconds: number;
}

export interface AnalyticsHeadline {
  today: VisitTotals;
  last_7_days: VisitTotals;
  /** Visitors active in the last five minutes. */
  live: number;
  updated_at: string | null;
}

/** Visitors today, this week and right now (who accepted analytics). Refreshes every 30 s. */
export function useAnalyticsHeadline() {
  return useQuery({
    queryKey: ['admin', 'analytics', 'headline'],
    staleTime: 20_000,
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_analytics_headline');
      if (error) throw error;
      return data as unknown as AnalyticsHeadline;
    },
  });
}

/** Unread partnership inquiries (also the sidebar badge). */
export function useUnreadInquiries() {
  return useQuery({
    queryKey: ['admin', 'inquiries-unread'],
    staleTime: 30_000,
    queryFn: async () => {
      const { count, error } = await supabase
        .from('partner_inquiries')
        .select('id', { count: 'exact', head: true })
        .is('read_at', null);
      if (error) throw error;
      return count ?? 0;
    },
  });
}

export interface ActivityRow {
  key: string;
  kind: 'registration' | 'inquiry' | 'change';
  at: string;
  /** Who acted, for changes (a profile id; empty for changes made in the database itself). */
  by?: string | null;
  /** For changes: what was done (added, edited, deleted) and to what (a speaker). */
  verb?: string;
  thing?: string;
  title: string;
  detail?: string;
  to?: string;
}

export const TABLE_NAMES: Record<string, string> = {
  event_settings: 'the settings',
  page_texts: 'a page text',
  site_strings: 'an interface text',
  nav_links: 'a menu link',
  cookie_items: 'a cookie list item',
  speakers: 'a speaker',
  tracks: 'a track',
  agenda_days: 'an agenda day',
  sessions: 'a session',
  session_speakers: 'a session’s speakers',
  partners: 'a partner',
  partnership_packages: 'a package',
  gallery_photos: 'a gallery photo',
  faqs: 'an FAQ',
  key_figures: 'a key figure',
  testimonials: 'a testimonial',
  hackathon_items: 'a hackathon item',
};

const VERBS: Record<string, string> = { insert: 'added', update: 'edited', delete: 'deleted' };

/** The name of a changed row, from whichever field it has. */
function rowName(data: unknown): string | undefined {
  if (!data || typeof data !== 'object') return undefined;
  const row = data as Record<string, unknown>;
  for (const field of ['name', 'title', 'label', 'question', 'author_name', 'key', 'value']) {
    const value = row[field];
    if (typeof value === 'string' && value.trim()) return value.trim().slice(0, 80);
  }
  return undefined;
}

/** The latest registrations, inquiries and content changes, newest first. */
export function useActivity(limit = 12) {
  return useQuery({
    queryKey: ['admin', 'activity', limit],
    staleTime: 30_000,
    queryFn: async (): Promise<ActivityRow[]> => {
      const [changes, registrations, inquiries] = await Promise.all([
        supabase
          .from('content_history')
          .select('id, table_name, action, changed_at, changed_by, old_data, new_data')
          .order('changed_at', { ascending: false })
          .limit(limit),
        supabase
          .from('registrations')
          .select('id, full_name, country, created_at')
          .order('created_at', { ascending: false })
          .limit(limit),
        supabase
          .from('partner_inquiries')
          .select('id, company, contact_name, created_at')
          .order('created_at', { ascending: false })
          .limit(limit),
      ]);
      for (const result of [changes, registrations, inquiries]) {
        if (result.error) throw result.error;
      }

      const rows: ActivityRow[] = [
        ...(changes.data ?? []).map((change) => ({
          key: `change:${change.id}`,
          kind: 'change' as const,
          at: change.changed_at,
          by: change.changed_by,
          verb: VERBS[change.action.toLowerCase()] ?? 'changed',
          thing: TABLE_NAMES[change.table_name] ?? change.table_name.replace(/_/g, ' '),
          title: '',
          detail: rowName(change.new_data) ?? rowName(change.old_data),
          to: '/admin/activity',
        })),
        ...(registrations.data ?? []).map((row) => ({
          key: `registration:${row.id}`,
          kind: 'registration' as const,
          at: row.created_at,
          title: `${row.full_name} registered`,
          to: `/admin/registrations?open=${row.id}`,
        })),
        ...(inquiries.data ?? []).map((row) => ({
          key: `inquiry:${row.id}`,
          kind: 'inquiry' as const,
          at: row.created_at,
          title: `${row.company} sent a partnership inquiry`,
          detail: row.contact_name,
          to: `/admin/inquiries?open=${row.id}`,
        })),
      ];
      return rows.sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit);
    },
  });
}
