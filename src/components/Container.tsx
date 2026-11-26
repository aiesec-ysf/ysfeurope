import type { ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';

/** Centred content column: max 1200px of content plus responsive side padding. */
export function Container({ className, ...rest }: ComponentPropsWithoutRef<'div'>) {
  return (
    <div
      className={cn('mx-auto box-content max-w-content px-4 sm:px-6 lg:px-8', className)}
      {...rest}
    />
  );
}
