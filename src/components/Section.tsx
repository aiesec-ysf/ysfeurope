import type { ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { Container } from './Container';
import { SectionDecor, type DecorVariant } from './SectionDecor';

const tones = {
  default: 'bg-surface',
  alt: 'bg-surface-alt',
  dark: 'on-dark bg-ink text-white',
} as const;

interface SectionProps extends ComponentPropsWithoutRef<'section'> {
  /** Alternate `default` and `alt` between consecutive sections. */
  tone?: keyof typeof tones;
  /** Subtle background graphics, for white (`default`) sections. */
  decor?: DecorVariant;
  containerClassName?: string;
}

/** Page section with the standard vertical rhythm: 64px on mobile, 96px on desktop. */
export function Section({
  tone = 'default',
  decor,
  className,
  containerClassName,
  children,
  ...rest
}: SectionProps) {
  return (
    <section
      className={cn(
        'py-16 lg:py-24',
        tones[tone],
        // No overflow clipping here (the decor layer clips itself): it would break position:
        // sticky inside the section, such as the filters on the Agenda page.
        decor && 'relative isolate',
        className,
      )}
      {...rest}
    >
      {decor ? <SectionDecor variant={decor} /> : null}
      <Container className={containerClassName}>{children}</Container>
    </section>
  );
}
