import { cn } from '@/lib/cn';

/** A placeholder block while data loads (never a spinner). */
export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn('admin-skeleton block rounded-md', className)} />;
}
