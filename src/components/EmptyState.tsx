import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** Shown when a list has no published items yet, e.g. "Speakers will be announced soon." */
export function EmptyState({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'rounded-card border border-dashed border-primary/40 bg-white px-6 py-10 text-center text-muted',
        className,
      )}
    >
      {children}
    </div>
  );
}
