import { queryOptions, useQuery } from '@tanstack/react-query';
import { fetchRows } from '@/lib/query';
import { assertSupabaseConfigured, supabase } from '@/lib/supabase';
import type { AgendaDay, SessionType, SpeakerSummary } from '@/lib/types';

interface RawSession {
  id: string;
  start_time: string;
  end_time: string | null;
  title: string;
  description: string;
  session_type: SessionType;
  room: string;
  sort_order: number;
  session_speakers: Array<{ sort_order: number; speakers: SpeakerSummary | null }>;
}

interface RawDay {
  id: string;
  day_date: string;
  label: string;
  sessions: RawSession[];
}

const SELECT = `
  id, day_date, label,
  sessions (
    id, start_time, end_time, title, description, session_type, room, sort_order,
    session_speakers ( sort_order, speakers ( id, slug, name, role, organisation, photo ) )
  )`;

/** Published days with their published sessions (in time order) and published speakers. */
export const agendaQuery = queryOptions({
  queryKey: ['public', 'agenda'],
  queryFn: async (): Promise<AgendaDay[]> => {
    assertSupabaseConfigured();
    // The explicit is_published filters matter: a logged-in admin may read drafts via RLS,
    // but the public pages must never show them.
    const days = await fetchRows<RawDay>(
      supabase
        .from('agenda_days')
        .select(SELECT)
        .eq('is_published', true)
        .eq('sessions.is_published', true)
        .eq('sessions.session_speakers.speakers.is_published', true)
        .order('sort_order')
        .order('day_date'),
    );

    return days.map((day) => ({
      id: day.id,
      day_date: day.day_date,
      label: day.label,
      sessions: [...day.sessions]
        .sort((a, b) => a.start_time.localeCompare(b.start_time) || a.sort_order - b.sort_order)
        .map((session) => ({
          id: session.id,
          start_time: session.start_time,
          end_time: session.end_time,
          title: session.title,
          description: session.description,
          session_type: session.session_type,
          room: session.room,
          speakers: [...session.session_speakers]
            .sort((a, b) => a.sort_order - b.sort_order)
            .flatMap((link) => (link.speakers ? [link.speakers] : [])),
        })),
    }));
  },
});

export function useAgenda() {
  return useQuery(agendaQuery);
}
