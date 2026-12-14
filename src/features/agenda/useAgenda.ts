import { useContent } from '@/features/content/useContent';
import type { Agenda, SiteContent, SpeakerSummary } from '@/lib/types';

/**
 * Published tracks and days, with each day's sessions (in time order) and their speakers.
 * The content already leaves out drafts, sessions in a draft track and unpublished speakers.
 */
function selectAgenda(content: SiteContent): Agenda {
  const speakers = new Map<string, SpeakerSummary>(
    content.speakers.map(({ id, slug, name, role, organisation, photo }) => [
      id,
      { id, slug, name, role, organisation, photo },
    ]),
  );
  return {
    tracks: content.tracks,
    days: content.agenda.map((day) => ({
      id: day.id,
      day_date: day.day_date,
      label: day.label,
      sessions: day.sessions.map(({ speaker_ids, ...session }) => ({
        ...session,
        speakers: speaker_ids.flatMap((id) => {
          const speaker = speakers.get(id);
          return speaker ? [speaker] : [];
        }),
      })),
    })),
  };
}

export function useAgenda() {
  return useContent(selectAgenda);
}
