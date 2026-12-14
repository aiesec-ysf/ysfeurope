import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** A key, as shown in shortcut hints. */
export function Kbd({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <kbd
      className={cn(
        'border-a-border bg-a-raised text-a-muted inline-flex h-5 min-w-5 items-center justify-center rounded border px-1 font-sans text-[0.6875rem] font-medium',
        className,
      )}
    >
      {children}
    </kbd>
  );
}
