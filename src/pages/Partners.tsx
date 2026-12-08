import { ArrowRight } from 'lucide-react';
import { useId } from 'react';
import { Button } from '@/components/Button';
import { CTABanner } from '@/components/CTABanner';
import { EmptyState } from '@/components/EmptyState';
import { InlineError } from '@/components/InlineError';
import { PageHero } from '@/components/PageHero';
import { Reveal } from '@/components/Reveal';
import { Section } from '@/components/Section';
import { Seo } from '@/components/Seo';
import { Skeleton } from '@/components/Skeleton';
import { useCta, useT } from '@/features/content/useT';
import { usePageText } from '@/features/pageTexts/usePageText';
import { PartnerCard } from '@/features/partners/PartnerCard';
import { PartnerProfile } from '@/features/partners/PartnerProfile';
import { usePartners } from '@/features/partners/usePartners';
import { cn } from '@/lib/cn';
import { linkProps } from '@/lib/links';
import type { Partner, PartnerTier } from '@/lib/types';
import { useProfileParam } from '@/lib/useProfileParam';

const TIERS: PartnerTier[] = ['main', 'gold', 'silver', 'community'];

/**
 * Cards get smaller from tier to tier. Rows are centred, so a tier with fewer partners than
 * columns still looks balanced. Gaps: 0.75rem on phones, 1.5rem from sm.
 */
const ITEM_WIDTHS: Record<PartnerTier, string> = {
  main: 'w-full md:w-[calc((100%-1.5rem)/2)]',
  gold: 'w-[calc((100%-0.75rem)/2)] sm:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-3rem)/3)]',
  silver:
    'w-[calc((100%-0.75rem)/2)] sm:w-[calc((100%-1.5rem)/2)] md:w-[calc((100%-3rem)/3)] lg:w-[calc((100%-4.5rem)/4)]',
  community:
    'w-[calc((100%-0.75rem)/2)] sm:w-[calc((100%-1.5rem)/2)] md:w-[calc((100%-3rem)/3)] lg:w-[calc((100%-4.5rem)/4)]',
};

/** One tier: its name between two hairlines, then its partners. */
function TierGroup({
  tier,
  partners,
  onSelect,
}: {
  tier: PartnerTier;
  partners: Partner[];
  onSelect: (partner: Partner) => void;
}) {
  const t = useT();
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="mt-16 first:mt-0 lg:mt-20">
      <h2
        id={headingId}
        className="flex items-center gap-4 text-eyebrow text-primary uppercase before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line"
      >
        {t(`partner_tiers.${tier}`)}
      </h2>
      <ul className="mt-8 flex flex-wrap justify-center gap-3 sm:gap-6">
        {partners.map((partner, index) => (
          <li key={partner.id} className={ITEM_WIDTHS[tier]}>
            <Reveal delay={(index % 4) * 60} className="h-full">
              <PartnerCard
                partner={partner}
                onSelect={() => onSelect(partner)}
                size={tier === 'main' ? 'lg' : 'md'}
              />
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Every partner, grouped by tier. A card opens the partner's full profile; its URL is
 * `/partners?partner=<slug>`, which the back button closes.
 */
export default function Partners() {
  const t = useT();
  const partnerCta = useCta('become_partner');
  const hero = usePageText('partners.hero');
  const closing = usePageText('partners.cta');
  const partners = usePartners();
  const profile = useProfileParam('partner');
  const selected =
    (profile.slug && partners.data?.find((partner) => partner.slug === profile.slug)) || null;

  return (
    <>
      <Seo page="partners" />
      <PageHero
        text={hero.data}
        isLoading={hero.isPending}
        fallbackTitle="Partners"
        cta={
          <Button
            {...linkProps(partnerCta.href)}
            size="lg"
            icon={<ArrowRight aria-hidden="true" className="size-4" />}
          >
            {partnerCta.label}
          </Button>
        }
      />

      <Section decor="bubbles">
        {partners.isError ? (
          <InlineError onRetry={() => void partners.refetch()} />
        ) : partners.isPending ? (
          <div className="flex flex-wrap justify-center gap-3 sm:gap-6">
            {Array.from({ length: 2 }, (_, i) => (
              <Skeleton key={i} className={cn('aspect-[3/2] rounded-card', ITEM_WIDTHS.main)} />
            ))}
          </div>
        ) : partners.data.length === 0 ? (
          <EmptyState>{t('empty.partners')}</EmptyState>
        ) : (
          TIERS.map((tier) => {
            const inTier = partners.data.filter((partner) => partner.tier === tier);
            return inTier.length > 0 ? (
              <TierGroup
                key={tier}
                tier={tier}
                partners={inTier}
                onSelect={(partner) => profile.open(partner.slug)}
              />
            ) : null;
          })
        )}
      </Section>

      <PartnerProfile partner={selected} onClose={profile.close} />

      <CTABanner
        title={closing.data?.title || partnerCta.label}
        body={closing.data?.body || undefined}
        cta={partnerCta}
      />
    </>
  );
}
