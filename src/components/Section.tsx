import type { ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { Container } from './Container';

const tones = {
  default: 'bg-surface',
  alt: 'bg-surface-alt',
  dark: 'on-dark bg-ink text-white',
} as const;

interface SectionProps extends ComponentPropsWithoutRef<'section'> {
  /** Alternate `default` and `alt` between consecutive sections. */
  tone?: keyof typeof tones;
  containerClassName?: string;
}

/** Page section with the standard vertical rhythm: 64px on mobile, 96px on desktop. */
export function Section({
  tone = 'default',
  className,
  containerClassName,
  children,
  ...rest
}: SectionProps) {
  return (
    <section className={cn('py-16 lg:py-24', tones[tone], className)} {...rest}>
      <Container className={containerClassName}>{children}</Container>
    </section>
  );
}
