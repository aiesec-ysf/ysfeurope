import { cn } from '@/lib/cn';
import type { PageText } from '@/lib/types';
import { SectionHeading } from './SectionHeading';
import { SkeletonText } from './Skeleton';

interface TextHeadingProps {
  text: PageText | null | undefined;
  isLoading: boolean;
  /** Also show the text's body as the intro paragraph. */
  withBody?: boolean;
  align?: 'left' | 'center';
  tone?: 'light' | 'dark';
  as?: 'h1' | 'h2' | 'h3';
  id?: string;
  className?: string;
}

/** A SectionHeading filled from an editable page text, with a skeleton while it loads. */
export function TextHeading({
  text,
  isLoading,
  withBody = true,
  align = 'left',
  tone,
  as,
  id,
  className,
}: TextHeadingProps) {
  if (isLoading) {
    return (
      <div className={cn('max-w-3xl', align === 'center' && 'mx-auto', className)}>
        <SkeletonText
          lines={1}
          className={cn('w-28 text-eyebrow', align === 'center' && 'mx-auto')}
        />
        <SkeletonText
          lines={1}
          className={cn('mt-4 w-3/4 text-h2', align === 'center' && 'mx-auto')}
        />
      </div>
    );
  }
  if (!text?.title) return null;
  return (
    <SectionHeading
      eyebrow={text.eyebrow || undefined}
      title={text.title}
      description={withBody ? text.body || undefined : undefined}
      align={align}
      tone={tone}
      as={as}
      id={id}
      className={className}
    />
  );
}
