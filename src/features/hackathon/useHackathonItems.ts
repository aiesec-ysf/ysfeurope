import { useContent } from '@/features/content/useContent';
import type { HackathonItemKind } from '@/lib/types';

/** Published hackathon items of one kind (steps, timeline, prizes, rules, jury), in order. */
export function useHackathonItems(kind: HackathonItemKind) {
  return useContent((content) => content.hackathon.filter((item) => item.kind === kind));
}
