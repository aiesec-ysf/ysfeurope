import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { cn } from '@/lib/cn';
import type { ImageAsset } from '@/lib/types';
import { Img } from './Img';

interface CardProps extends ComponentPropsWithoutRef<'div'> {
  /** Lift with a soft shadow on hover (for clickable cards). */
  interactive?: boolean;
}

/** White card with a hairline border; shadows only appear on hover. */
export function Card({ interactive = false, className, ...rest }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-card border border-line bg-white',
        interactive &&
          'transition-[transform,box-shadow] duration-300 ease-soft hover:-translate-y-1 hover:shadow-card motion-reduce:hover:translate-y-0',
        className,
      )}
      {...rest}
    />
  );
}

interface HighlightCardProps {
  image?: ImageAsset | null;
  icon?: ReactNode;
  title: string;
  children: ReactNode;
  className?: string;
}

/**
 * Highlight card from the reference layout: image on top, short accent line, bold title, short
 * text. A glass card with a slowly moving border.
 */
export function HighlightCard({ image, icon, title, children, className }: HighlightCardProps) {
  return (
    <div
      className={cn(
        'glass flex h-full moving-border flex-col overflow-hidden rounded-card glass-light',
        className,
      )}
    >
      {image ? (
        <div className="aspect-[3/2] overflow-hidden bg-primary-tint">
          <Img
            image={image}
            sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw"
            className="size-full object-cover"
          />
        </div>
      ) : null}
      <div className="flex flex-1 flex-col p-6 sm:p-7">
        {icon ? <div className="mb-4 text-primary">{icon}</div> : null}
        <span aria-hidden="true" className="block h-[3px] w-10 rounded-full bg-primary" />
        <h3 className="mt-4 text-h3">{title}</h3>
        <div className="mt-2 text-muted">{children}</div>
      </div>
    </div>
  );
}
