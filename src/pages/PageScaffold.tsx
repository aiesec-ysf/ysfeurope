import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/Button';
import { CTABanner } from '@/components/CTABanner';
import { EmptyState } from '@/components/EmptyState';
import { PageHero } from '@/components/PageHero';
import { Section } from '@/components/Section';
import { Seo } from '@/components/Seo';
import type { PageSeoKey } from '@/content/seo';
import type { PageTextKey } from '@/features/pageTexts/keys';
import { usePageText } from '@/features/pageTexts/usePageText';

interface PageScaffoldProps {
  seo: PageSeoKey;
  heroKey: PageTextKey;
  ctaKey?: PageTextKey;
  fallbackTitle: string;
  cta: { label: string; to: string };
}

/**
 * TEMPORARY (Phase 3): hero + primary CTA + closing banner for pages whose content is built in
 * Phase 4. Already data-driven, so the page copy can be checked and edited.
 */
export function PageScaffold({ seo, heroKey, ctaKey, fallbackTitle, cta }: PageScaffoldProps) {
  const hero = usePageText(heroKey);
  const closing = usePageText(ctaKey ?? heroKey);
  return (
    <>
      <Seo page={seo} />
      <PageHero
        text={hero.data}
        isLoading={hero.isPending}
        fallbackTitle={fallbackTitle}
        cta={
          <Button to={cta.to} size="lg" icon={<ArrowRight aria-hidden="true" className="size-4" />}>
            {cta.label}
          </Button>
        }
      />
      <Section>
        <EmptyState>This page’s content is coming in the next build step.</EmptyState>
      </Section>
      {ctaKey ? (
        <CTABanner
          title={closing.data?.title || cta.label}
          body={closing.data?.body || undefined}
          cta={cta}
        />
      ) : null}
    </>
  );
}
