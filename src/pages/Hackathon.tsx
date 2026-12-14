import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/Button';
import { CTABanner } from '@/components/CTABanner';
import { InlineError } from '@/components/InlineError';
import { PageHero } from '@/components/PageHero';
import { Reveal } from '@/components/Reveal';
import { RichText } from '@/components/RichText';
import { Section } from '@/components/Section';
import { Seo } from '@/components/Seo';
import { Skeleton } from '@/components/Skeleton';
import { SplitLayout } from '@/components/SplitLayout';
import { TextHeading } from '@/components/TextHeading';
import { useCta, useT } from '@/features/content/useT';
import { PrizeCards } from '@/features/hackathon/PrizeCards';
import { useHackathonItems } from '@/features/hackathon/useHackathonItems';
import { usePageText } from '@/features/pageTexts/usePageText';
import { PartnerCard } from '@/features/partners/PartnerCard';
import { PartnerProfile } from '@/features/partners/PartnerProfile';
import { usePartners } from '@/features/partners/usePartners';
import { cn } from '@/lib/cn';
import { linkProps } from '@/lib/links';
import { useProfileParam } from '@/lib/useProfileParam';

const arrow = <ArrowRight aria-hidden="true" className="size-4" />;

/** What the hackathon is: text with highlights next to a photo. */
function ConceptSection() {
  const text = usePageText('hackathon.concept');
  if (!text.isPending && !text.data) return null;
  return (
    <Section decor="waves">
      <SplitLayout image={text.data?.image} isLoading={text.isPending} imageSide="right">
        <Reveal>
          <TextHeading text={text.data} isLoading={text.isPending} withBody={false} />
          {text.data?.body ? <RichText text={text.data.body} className="mt-6 text-muted" /> : null}
        </Reveal>
      </SplitLayout>
    </Section>
  );
}

/**
 * The steps as a stepper: numbered circles joined by a line, running down the page on phones
 * and tablets and across it from lg, each with a glass card saying when and what happens.
 * Each circle sits at the middle of its card (feedback 2026-12-02): beside it, vertically
 * centred, on phones; above it, horizontally centred, from lg.
 */
function StepsSection() {
  const text = usePageText('hackathon.steps');
  const steps = useHackathonItems('step');
  if (steps.isSuccess && steps.data.length === 0) return null;

  const line = 'absolute w-px bg-primary/30 lg:top-6 lg:bottom-auto lg:h-px lg:w-auto';

  return (
    <Section tone="alt">
      <TextHeading text={text.data} isLoading={text.isPending} />
      {steps.isError ? (
        <InlineError className="mt-12" onRetry={() => void steps.refetch()} />
      ) : steps.isPending ? (
        <div className="mt-12 grid gap-5 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-48 rounded-card" />
          ))}
        </div>
      ) : (
        <ol className="mt-12 grid gap-5 lg:grid-cols-4">
          {steps.data.map((step, index) => (
            <li key={step.id}>
              <Reveal
                delay={index * 80}
                className="relative grid h-full grid-cols-[3rem_minmax(0,1fr)] gap-x-4 lg:flex lg:flex-col lg:gap-6"
              >
                {/*
                 * The line through the steps, drawn as two halves per step that meet in the
                 * middle of the gap; each half stops just short of its circle.
                 */}
                {index > 0 ? (
                  <span
                    aria-hidden="true"
                    className={cn(
                      line,
                      '-top-2.5 bottom-[calc(50%+2rem)] left-6 lg:right-[calc(50%+2rem)] lg:-left-2.5',
                    )}
                  />
                ) : null}
                {index < steps.data.length - 1 ? (
                  <span
                    aria-hidden="true"
                    className={cn(
                      line,
                      'top-[calc(50%+2rem)] -bottom-2.5 left-6 lg:-right-2.5 lg:left-[calc(50%+2rem)]',
                    )}
                  />
                ) : null}
                {/* The list already numbers the steps for screen readers. */}
                <span
                  aria-hidden="true"
                  className="flex size-12 items-center justify-center self-center rounded-full bg-primary text-lg font-bold text-white tabular-nums"
                >
                  {index + 1}
                </span>
                <div className="glass hover-lift moving-border-hover rounded-card p-6 glass-light lg:flex-1">
                  {step.subtitle ? (
                    <p className="text-eyebrow text-primary uppercase">{step.subtitle}</p>
                  ) : null}
                  <h3 className="mt-2 text-xl leading-snug font-semibold">{step.title}</h3>
                  {step.description ? <p className="mt-3 text-muted">{step.description}</p> : null}
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      )}
    </Section>
  );
}

/** The prizes in gold on ink, like on Home. */
function PrizesSection() {
  const t = useT();
  const text = usePageText('hackathon.prizes');
  const prizes = useHackathonItems('prize');
  if (prizes.isError || (prizes.isSuccess && prizes.data.length === 0)) return null;

  return (
    <Section tone="dark" className="relative isolate overflow-hidden">
      <div className="max-w-3xl">
        {text.data?.eyebrow ? (
          <p className="text-eyebrow text-gold-light uppercase">{text.data.eyebrow}</p>
        ) : null}
        <h2 className="mt-3 gold-text text-h2 font-bold">
          {text.data?.title || t('hackathon.prizes_heading')}
        </h2>
        <span aria-hidden="true" className="mt-5 block h-[3px] w-12 rounded-full bg-gold" />
      </div>
      {prizes.isPending ? (
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="h-40 animate-pulse rounded-card bg-white/10" />
          ))}
        </div>
      ) : (
        <PrizeCards prizes={prizes.data} className="mt-12" />
      )}
    </Section>
  );
}

/**
 * The main partners: they set the challenges, mentor the teams and sit on the jury. The same
 * cards as on the Partners page; a card opens the partner's profile here, at
 * `/hackathon?partner=<slug>`.
 */
function MainPartnersSection() {
  const text = usePageText('hackathon.partners');
  const partners = usePartners();
  const profile = useProfileParam('partner');
  const main = (partners.data ?? []).filter((partner) => partner.tier === 'main');
  const selected = (profile.slug && main.find((partner) => partner.slug === profile.slug)) || null;
  if (partners.isError || (partners.isSuccess && main.length === 0)) return null;

  // Cards keep a comfortable width and stay centred, however many main partners there are.
  const grid = 'mt-12 grid grid-cols-[repeat(auto-fit,minmax(16rem,28rem))] justify-center gap-6';

  return (
    <Section decor="bubbles">
      <TextHeading text={text.data} isLoading={text.isPending} align="center" />
      {partners.isPending ? (
        <div className={grid}>
          {Array.from({ length: 2 }, (_, i) => (
            <Skeleton key={i} className="aspect-[3/2] rounded-card" />
          ))}
        </div>
      ) : (
        <ul className={grid}>
          {main.map((partner, index) => (
            <li key={partner.id}>
              <Reveal delay={index * 80} className="h-full">
                <PartnerCard
                  partner={partner}
                  onSelect={() => profile.open(partner.slug)}
                  size="lg"
                />
              </Reveal>
            </li>
          ))}
        </ul>
      )}
      <PartnerProfile partner={selected} onClose={profile.close} />
    </Section>
  );
}

/** Everything about the hackathon, which every participant takes part in. */
export default function Hackathon() {
  const joinCta = useCta('join_hackathon');
  const hero = usePageText('hackathon.hero');
  const closing = usePageText('hackathon.cta');
  return (
    <>
      <Seo page="hackathon" />
      <PageHero
        text={hero.data}
        isLoading={hero.isPending}
        fallbackTitle="The hackathon"
        cta={
          <Button {...linkProps(joinCta.href)} size="lg" icon={arrow}>
            {joinCta.label}
          </Button>
        }
      />
      <ConceptSection />
      <StepsSection />
      <PrizesSection />
      <MainPartnersSection />
      <CTABanner
        title={closing.data?.title || joinCta.label}
        body={closing.data?.body || undefined}
        cta={joinCta}
      />
    </>
  );
}
