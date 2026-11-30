import { queryOptions, useQuery } from '@tanstack/react-query';
import { fetchRows } from '@/lib/query';
import { assertSupabaseConfigured, supabase } from '@/lib/supabase';
import type { Agenda, SessionType, SpeakerSummary, Track } from '@/lib/types';

interface RawSession {
  id: string;
  track_id: string | null;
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
    id, track_id, start_time, end_time, title, description, session_type, room, sort_order,
    session_speakers ( sort_order, speakers ( id, slug, name, role, organisation, photo ) )
  )`;

/** Published tracks and days, with each day's published sessions (in time order) and speakers. */
export const agendaQuery = queryOptions({
  queryKey: ['public', 'agenda'],
  queryFn: async (): Promise<Agenda> => {
    assertSupabaseConfigured();
    // The explicit is_published filters matter: a logged-in admin may read drafts via RLS,
    // but the public pages must never show them.
    const [days, tracks] = await Promise.all([
      fetchRows<RawDay>(
        supabase
          .from('agenda_days')
          .select(SELECT)
          .eq('is_published', true)
          .eq('sessions.is_published', true)
          .eq('sessions.session_speakers.speakers.is_published', true)
          .order('sort_order')
          .order('day_date'),
      ),
      fetchRows<Track>(
        supabase
          .from('tracks')
          .select('id, name, description')
          .eq('is_published', true)
          .order('sort_order')
          .order('name'),
      ),
    ]);

    const publishedTracks = new Set(tracks.map((track) => track.id));

    return {
      tracks,
      days: days.map((day) => ({
        id: day.id,
        day_date: day.day_date,
        label: day.label,
        sessions: day.sessions
          // A session in a draft track stays hidden until its track is published.
          .filter((session) => !session.track_id || publishedTracks.has(session.track_id))
          .sort((a, b) => a.start_time.localeCompare(b.start_time) || a.sort_order - b.sort_order)
          .map((session) => ({
            id: session.id,
            track_id: session.track_id,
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
      })),
    };
  },
});

export function useAgenda() {
  return useQuery(agendaQuery);
}
