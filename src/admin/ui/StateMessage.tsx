import { CircleAlert, Inbox, WifiOff, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Button } from './Button';

type Tone = 'empty' | 'error' | 'offline';

const icons: Record<Tone, LucideIcon> = { empty: Inbox, error: CircleAlert, offline: WifiOff };

interface StateMessageProps {
  tone?: Tone;
  title: string;
  description?: ReactNode;
  /** Shows a "Try again" button. */
  onRetry?: () => void;
  action?: ReactNode;
  className?: string;
}

/** What a screen or card shows when it has nothing yet, failed, or is offline. */
export function StateMessage({
  tone = 'empty',
  title,
  description,
  onRetry,
  action,
  className,
}: StateMessageProps) {
  const Icon = icons[tone];
  return (
    <div
      role={tone === 'error' ? 'alert' : undefined}
      className={cn('flex flex-col items-center px-6 py-10 text-center', className)}
    >
      <span
        className={cn(
          'flex size-10 items-center justify-center rounded-full',
          tone === 'error' ? 'bg-a-danger-soft text-a-danger' : 'bg-a-hover text-a-muted',
        )}
      >
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <p className="text-a-text mt-3 font-medium">{title}</p>
      {description ? (
        <p className="text-a-muted mt-1 max-w-sm text-[0.8125rem]">{description}</p>
      ) : null}
      {onRetry || action ? (
        <div className="mt-4 flex gap-2">
          {onRetry ? (
            <Button size="sm" onClick={onRetry}>
              Try again
            </Button>
          ) : null}
          {action}
        </div>
      ) : null}
    </div>
  );
}
