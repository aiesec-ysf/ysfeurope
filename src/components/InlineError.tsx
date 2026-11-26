import { RotateCw } from 'lucide-react';
import { UI } from '@/content/ui';
import { cn } from '@/lib/cn';

/** Compact error for a section that failed to load, with a retry button. */
export function InlineError({ onRetry, className }: { onRetry?: () => void; className?: string }) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-wrap items-center gap-x-4 gap-y-2 rounded-card border border-line bg-white px-5 py-4 text-muted',
        className,
      )}
    >
      <span>{UI.loadError}</span>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex min-h-11 items-center gap-2 font-semibold text-primary hover:text-primary-dark"
        >
          <RotateCw aria-hidden="true" className="size-4" />
          {UI.retry}
        </button>
      ) : null}
    </div>
  );
}
