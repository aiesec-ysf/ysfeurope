import type { AgendaSession, Track } from '@/lib/types';

/** Sessions that start at the same time. */
export interface AgendaSlot {
  /** Shared start time, 'HH:MM:SS'. */
  start: string;
  /** Sessions for everyone. */
  plenary: AgendaSession[];
  /** Sessions per track, in the order of the tracks passed to `toSlots` (empty: nothing there). */
  byTrack: AgendaSession[][];
}

/** Brand colours only: together with the track's name they tell tracks apart. */
const TRACK_ACCENTS = ['bg-primary', 'bg-ink', 'bg-primary-light', 'bg-primary-dark'] as const;

/** A track's colour, by its position among all tracks, so it is the same on every day. */
export function trackAccent(tracks: Track[], track: Track): string {
  const index = tracks.findIndex((item) => item.id === track.id);
  return TRACK_ACCENTS[Math.max(index, 0) % TRACK_ACCENTS.length] ?? TRACK_ACCENTS[0];
}

/** The tracks that have at least one session in `sessions`, in track order. */
export function tracksIn(sessions: AgendaSession[], tracks: Track[]): Track[] {
  return tracks.filter((track) => sessions.some((session) => session.track_id === track.id));
}

/**
 * Groups a day's sessions (already sorted by start time) into time slots. A slot either holds
 * sessions for everyone, or parallel sessions placed in their track's column.
 */
export function toSlots(sessions: AgendaSession[], tracks: Track[]): AgendaSlot[] {
  const slots: AgendaSlot[] = [];
  for (const session of sessions) {
    let slot = slots.at(-1);
    if (!slot || slot.start !== session.start_time) {
      slot = { start: session.start_time, plenary: [], byTrack: tracks.map(() => []) };
      slots.push(slot);
    }
    const column = tracks.findIndex((track) => track.id === session.track_id);
    if (column >= 0) slot.byTrack[column]?.push(session);
    else slot.plenary.push(session);
  }
  return slots;
}
