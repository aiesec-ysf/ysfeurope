import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { UI } from '@/content/ui';
import type { Partner } from '@/lib/types';
import { Container } from './Container';
import { Img } from './Img';
import { Skeleton } from './Skeleton';

interface LogoStripProps {
  label: string;
  partners: Partner[];
  isLoading: boolean;
}

/** White band of partner logos directly under the hero. */
export function LogoStrip({ label, partners, isLoading }: LogoStripProps) {
  const withLogos = partners.filter((partner) => partner.logo);
  if (!isLoading && withLogos.length === 0) return null;

  return (
    <section aria-label={label || UI.allPartners} className="border-b border-line bg-white">
      <Container className="flex flex-col gap-6 py-8 lg:flex-row lg:items-center lg:gap-12 lg:py-10">
        {label ? <p className="shrink-0 text-eyebrow text-muted uppercase">{label}</p> : null}
        <ul className="flex flex-1 flex-wrap items-center gap-x-10 gap-y-6">
          {isLoading
            ? Array.from({ length: 6 }, (_, i) => (
                <li key={i}>
                  <Skeleton className="h-10 w-28" />
                </li>
              ))
            : withLogos.map((partner) =>
                partner.logo ? (
                  <li key={partner.id}>
                    <Img
                      image={partner.logo}
                      alt={partner.name}
                      sizes="128px"
                      className="h-10 w-auto max-w-32 object-contain lg:h-12"
                    />
                  </li>
                ) : null,
              )}
        </ul>
        <Link
          to="/partners"
          className="inline-flex min-h-11 shrink-0 items-center gap-2 text-sm font-semibold text-primary hover:text-primary-dark"
        >
          {UI.allPartners}
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </Container>
    </section>
  );
}
