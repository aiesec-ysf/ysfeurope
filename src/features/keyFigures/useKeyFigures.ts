import { useContent } from '@/features/content/useContent';
import type { KeyFigureContext } from '@/lib/types';

export function useKeyFigures(context: KeyFigureContext) {
  return useContent((content) => content.figures.filter((figure) => figure.context === context));
}
