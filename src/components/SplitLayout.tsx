import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import type { ImageAsset } from '@/lib/types';
import { Img } from './Img';
import { Skeleton } from './Skeleton';

interface SplitLayoutProps {
  image: ImageAsset | null | undefined;
  /** Alternate left/right between consecutive split sections. On mobile the image is always on top. */
  imageSide?: 'left' | 'right';
  isLoading?: boolean;
  children: ReactNode;
}

/** Image on one side, text on the other (reference layout). */
export function SplitLayout({
  image,
  imageSide = 'left',
  isLoading = false,
  children,
}: SplitLayoutProps) {
  return (
    <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
      <div className={cn('relative', imageSide === 'right' && 'lg:order-2')}>
        <div className="aspect-[4/3] overflow-hidden rounded-card bg-primary-tint">
          {image ? (
            <Img
              image={image}
              sizes="(min-width: 1280px) 568px, (min-width: 1024px) 45vw, 100vw"
              className="size-full object-cover"
            />
          ) : isLoading ? (
            <Skeleton className="size-full rounded-none" />
          ) : null}
        </div>
        <span
          aria-hidden="true"
          className={cn(
            'absolute -bottom-3 h-1.5 w-24 rounded-full bg-primary',
            imageSide === 'right' ? 'right-8' : 'left-8',
          )}
        />
      </div>
      <div>{children}</div>
    </div>
  );
}
