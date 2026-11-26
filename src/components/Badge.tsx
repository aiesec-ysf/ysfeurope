import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import type { SessionType } from '@/lib/types';

/** Colour per session type. All combinations pass WCAG AA for small text. */
const tones: Record<SessionType | 'neutral' | 'highlight', string> = {
  keynote: 'bg-primary text-white',
  panel: 'bg-primary-tint text-primary-dark',
  workshop: 'bg-ink text-white',
  hackathon: 'border border-primary text-primary-dark bg-white',
  networking: 'bg-surface-alt text-ink border border-line',
  break: 'bg-surface-alt text-muted',
  neutral: 'bg-surface-alt text-muted',
  highlight: 'bg-primary-tint text-primary-dark',
};

export function Badge({
  tone = 'neutral',
  className,
  children,
}: {
  tone?: keyof typeof tones;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-1 text-[0.6875rem] leading-none font-semibold tracking-[0.08em] uppercase',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
