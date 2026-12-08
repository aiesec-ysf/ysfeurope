import type { CSSProperties } from 'react';
import { useT } from '@/features/content/useT';
import type { Partner } from '@/lib/types';
import { Container } from './Container';
import { Img } from './Img';
import { Skeleton } from './Skeleton';

interface LogoStripProps {
  label: string;
  partners: Partner[];
  isLoading: boolean;
}

/**
 * White band under the hero with the partner logos scrolling by on one line (styles:
 * `.marquee` in index.css). It pauses under the mouse and while a logo has keyboard focus;
 * people who prefer reduced motion get a still, wrapped row instead.
 */
export function LogoStrip({ label, partners, isLoading }: LogoStripProps) {
  const t = useT();
  const withLogos = partners.filter((partner) => partner.logo);
  if (!isLoading && withLogos.length === 0) return null;

  // The list is rendered twice for a seamless loop; the copy is hidden and can't be focused.
  const logos = (copy: boolean) =>
    withLogos.map((partner) => {
      if (!partner.logo) return null;
      const image = (
        <Img
          image={partner.logo}
          alt={copy ? '' : partner.name}
          sizes="128px"
          className="h-10 w-auto max-w-32 object-contain lg:h-12"
        />
      );
      return (
        <li key={partner.id} className="shrink-0">
          {partner.website_url ? (
            <a
              href={partner.website_url}
              target="_blank"
              rel="noopener noreferrer"
              tabIndex={copy ? -1 : undefined}
              className="block rounded-btn"
            >
              {image}
            </a>
          ) : (
            image
          )}
        </li>
      );
    });

  return (
    <section
      aria-label={label || t('partners.strip_label')}
      className="border-b border-line bg-white"
    >
      <Container className="flex flex-col gap-5 py-8 lg:flex-row lg:items-center lg:gap-10 lg:py-10">
        {label ? <p className="shrink-0 text-eyebrow text-muted uppercase">{label}</p> : null}
        {isLoading ? (
          <div className="flex gap-10 overflow-hidden">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-10 w-28 shrink-0" />
            ))}
          </div>
        ) : (
          <div
            className="marquee min-w-0 flex-1"
            // About 4 seconds per logo keeps the speed the same however many there are.
            style={
              { '--marquee-duration': `${Math.max(24, withLogos.length * 4)}s` } as CSSProperties
            }
          >
            <ul className="marquee-group">{logos(false)}</ul>
            <ul className="marquee-group" aria-hidden="true">
              {logos(true)}
            </ul>
          </div>
        )}
      </Container>
    </section>
  );
}
