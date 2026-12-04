import type { Agenda, AgendaDay, AgendaSession, Track } from '@/lib/types';

export interface SpeakerSession {
  session: AgendaSession;
  day: AgendaDay;
  track: Track | undefined;
}

/** The sessions a speaker takes part in, in programme order. */
export function sessionsOf(speakerId: string, agenda: Agenda | undefined): SpeakerSession[] {
  if (!agenda) return [];
  return agenda.days.flatMap((day) =>
    day.sessions
      .filter((session) => session.speakers.some((speaker) => speaker.id === speakerId))
      .map((session) => ({
        session,
        day,
        track: agenda.tracks.find((track) => track.id === session.track_id),
      })),
  );
}
