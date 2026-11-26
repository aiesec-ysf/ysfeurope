import { cn } from '@/lib/cn';

/** Placeholder block shown while content loads. Size it like the content it replaces. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse rounded-btn bg-primary-tint/70', className)}
    />
  );
}

/** A few lines of placeholder text. */
export function SkeletonText({
  lines = 3,
  className,
  tone = 'light',
}: {
  lines?: number;
  className?: string;
  tone?: 'light' | 'dark';
}) {
  return (
    <div aria-hidden="true" className={cn('space-y-3', className)}>
      {Array.from({ length: lines }, (_, i) => (
        <div
          key={i}
          className={cn(
            'h-[1em] animate-pulse rounded-full',
            tone === 'dark' ? 'bg-white/15' : 'bg-primary-tint/70',
            i === lines - 1 && lines > 1 ? 'w-2/3' : 'w-full',
          )}
        />
      ))}
    </div>
  );
}
