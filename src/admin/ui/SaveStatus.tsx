import { cn } from '@/lib/cn';

export type SaveState = 'idle' | 'dirty' | 'saving' | 'saved' | 'error';

const STATES: Record<Exclude<SaveState, 'idle'>, { dot: string; label: string }> = {
  dirty: { dot: 'bg-a-warning', label: 'Unsaved changes' },
  saving: {
    dot: 'bg-a-accent motion-safe:animate-[admin-pulse_1s_ease-in-out_infinite]',
    label: 'Saving…',
  },
  saved: { dot: 'bg-a-success', label: 'Saved · live' },
  error: { dot: 'bg-a-danger', label: 'Not saved' },
};

/** Where an editor stands: unsaved, saving, saved (and so live on the site), or failed. */
export function SaveStatus({ state, className }: { state: SaveState; className?: string }) {
  const current = state === 'idle' ? null : STATES[state];
  return (
    <span
      role="status"
      aria-live="polite"
      className={cn(
        'text-a-muted inline-flex items-center gap-1.5 text-[0.8125rem] whitespace-nowrap',
        className,
      )}
    >
      {current ? (
        <>
          <span aria-hidden="true" className={cn('size-2 rounded-full', current.dot)} />
          {current.label}
        </>
      ) : null}
    </span>
  );
}
