import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/Button';
import { Reveal } from '@/components/Reveal';
import { useT } from '@/features/content/useT';
import { cn } from '@/lib/cn';
import type { PartnershipPackage } from '@/lib/types';

interface PackageCardsProps {
  packages: PartnershipPackage[];
  /** "Choose Gold": preselects the package in the inquiry form and scrolls to it. */
  onChoose: (name: string) => void;
}

/**
 * The partnership packages side by side. The highlighted one is solid brand purple with a
 * moving border and a "Most popular" badge.
 */
export function PackageCards({ packages, onChoose }: PackageCardsProps) {
  const t = useT();
  return (
    <ul className="mt-12 grid gap-6 lg:grid-cols-3">
      {packages.map((pack, index) => {
        const highlighted = pack.is_highlighted;
        return (
          <li key={pack.id}>
            <Reveal delay={index * 80} className="h-full">
              <article
                className={cn(
                  'glass relative flex h-full flex-col rounded-card p-6 sm:p-8',
                  highlighted ? 'moving-border text-white glass-purple on-dark' : 'glass-light',
                )}
              >
                {highlighted ? (
                  <p className="absolute -top-3.5 left-6 z-10 rounded-full bg-white px-3 py-1 text-xs font-semibold tracking-[0.08em] text-primary-dark uppercase shadow-card">
                    {t('packages.most_popular')}
                  </p>
                ) : null}
                <h3 className="text-h3">{pack.name}</h3>
                {pack.price_label ? (
                  <p className="mt-3 text-4xl font-bold tracking-tight">{pack.price_label}</p>
                ) : null}
                {pack.summary ? (
                  <p className={cn('mt-3', highlighted ? 'text-white/85' : 'text-muted')}>
                    {pack.summary}
                  </p>
                ) : null}
                {pack.benefits.length > 0 ? (
                  <ul
                    className={cn(
                      'mt-6 space-y-3 border-t pt-6',
                      highlighted ? 'border-white/20' : 'border-line',
                    )}
                  >
                    {pack.benefits.map((benefit) => (
                      <li key={benefit} className="flex gap-3">
                        <span
                          aria-hidden="true"
                          className={cn(
                            'mt-[0.6em] size-1.5 shrink-0 rounded-full',
                            highlighted ? 'bg-white' : 'bg-primary',
                          )}
                        />
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
                <div className="mt-auto pt-8">
                  <Button
                    variant={highlighted ? 'inverse' : 'primary'}
                    className="w-full"
                    onClick={() => onChoose(pack.name)}
                    icon={<ArrowRight aria-hidden="true" className="size-4" />}
                  >
                    {t('packages.choose', { name: pack.name })}
                  </Button>
                </div>
              </article>
            </Reveal>
          </li>
        );
      })}
    </ul>
  );
}
