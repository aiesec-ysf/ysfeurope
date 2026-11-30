import { cn } from '@/lib/cn';
import { Highlighted } from './RichText';

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: 'left' | 'center';
  /** Heading level; sections use h2, page heroes h1. */
  as?: 'h1' | 'h2' | 'h3';
  /** `dark` for headings on ink or purple backgrounds. */
  tone?: 'light' | 'dark';
  id?: string;
  className?: string;
}

/** Eyebrow label + large heading + short accent line (+ optional intro). */
export function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'left',
  as: Tag = 'h2',
  tone = 'light',
  id,
  className,
}: SectionHeadingProps) {
  const dark = tone === 'dark';
  return (
    <div className={cn('max-w-3xl', align === 'center' && 'mx-auto text-center', className)}>
      {eyebrow ? (
        <p className={cn('text-eyebrow uppercase', dark ? 'text-primary-tint' : 'text-primary')}>
          {eyebrow}
        </p>
      ) : null}
      <Tag id={id} className={cn('text-h2', eyebrow && 'mt-3', dark ? 'text-white' : 'text-ink')}>
        {title}
      </Tag>
      <span
        aria-hidden="true"
        className={cn(
          'mt-5 block h-[3px] w-12 rounded-full',
          dark ? 'bg-primary-light' : 'bg-primary',
          align === 'center' && 'mx-auto',
        )}
      />
      {description ? (
        <p className={cn('mt-6 text-lead', dark ? 'text-white/85' : 'text-muted')}>
          <Highlighted
            text={description}
            className={cn('font-semibold', dark ? 'text-primary-light' : 'text-primary')}
          />
        </p>
      ) : null}
    </div>
  );
}
