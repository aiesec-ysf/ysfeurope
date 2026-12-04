import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/Button';
import { CountUp } from '@/components/CountUp';
import { CTABanner } from '@/components/CTABanner';
import { EmptyState } from '@/components/EmptyState';
import { Img } from '@/components/Img';
import { InlineError } from '@/components/InlineError';
import { LogoStrip } from '@/components/LogoStrip';
import { Reveal } from '@/components/Reveal';
import { RichText } from '@/components/RichText';
import { Section } from '@/components/Section';
import { Skeleton } from '@/components/Skeleton';
import { SplitLayout } from '@/components/SplitLayout';
import { TextHeading } from '@/components/TextHeading';
import { CTA, UI } from '@/content/ui';
import { FaqList } from '@/features/faqs/FaqList';
import { useFaqs } from '@/features/faqs/useFaqs';
import { GalleryGrid } from '@/features/gallery/GalleryGrid';
import { useGallery } from '@/features/gallery/useGallery';
import { PrizeCards } from '@/features/hackathon/PrizeCards';
import { useHackathonItems } from '@/features/hackathon/useHackathonItems';
import { useKeyFigures } from '@/features/keyFigures/useKeyFigures';
import { usePageText } from '@/features/pageTexts/usePageText';
import { usePartners } from '@/features/partners/usePartners';
import { SpeakerCard, SpeakerCardSkeleton } from '@/features/speakers/SpeakerCard';
import { useSpeakers } from '@/features/speakers/useSpeakers';
import { cn } from '@/lib/cn';
import type { PageText } from '@/lib/types';

const arrow = <ArrowRight aria-hidden="true" className="size-4" />;

/** Logos of main, gold and silver partners on a white band under the hero. */
export function PartnerStrip() {
  const partners = usePartners();
  const text = usePageText('home.partners');
  if (partners.isError) return null;
  const featured = (partners.data ?? []).filter((partner) => partner.tier !== 'community');
  return (
    <LogoStrip
      label={text.data?.eyebrow ?? ''}
      partners={featured}
      isLoading={partners.isPending}
    />
  );
}

export function AboutSection() {
  const text = usePageText('home.about');
  if (!text.isPending && !text.data) return null;
  return (
    <Section tone="alt">
      <SplitLayout image={text.data?.image} isLoading={text.isPending}>
        <Reveal>
          <TextHeading text={text.data} isLoading={text.isPending} withBody={false} />
          {text.data?.body ? <RichText text={text.data.body} className="mt-6 text-muted" /> : null}
        </Reveal>
      </SplitLayout>
    </Section>
  );
}

/** The forum's two themes as two large glass cards: everything else is built around them. */
export function ThemesSection() {
  const intro = usePageText('home.themes');
  const fairness = usePageText('home.theme_fairness');
  const employment = usePageText('home.theme_employment');
  const themes = [fairness.data, employment.data].filter((theme): theme is PageText =>
    Boolean(theme?.title),
  );
  if (!intro.isPending && !intro.data && themes.length === 0) return null;

  return (
    <Section decor="waves">
      <TextHeading text={intro.data} isLoading={intro.isPending} />
      <ul className="mt-12 grid gap-6 md:grid-cols-2">
        {intro.isPending
          ? Array.from({ length: 2 }, (_, i) => (
              <li key={i}>
                <Skeleton className="h-72 rounded-card" />
              </li>
            ))
          : themes.map((theme, index) => (
              <li key={theme.key}>
                <Reveal delay={index * 80} className="h-full">
                  <div
                    className={cn(
                      'glass flex h-full hover-lift moving-border flex-col rounded-card p-8 text-white on-dark sm:p-10',
                      index % 2 === 0 ? 'glass-purple' : 'glass-ink',
                    )}
                  >
                    {theme.eyebrow ? (
                      <p className="text-eyebrow text-white/90 uppercase">{theme.eyebrow}</p>
                    ) : null}
                    <h3 className="mt-3 text-2xl leading-tight font-semibold sm:text-3xl">
                      {theme.title}
                    </h3>
                    {theme.body ? <p className="mt-4 text-white/90">{theme.body}</p> : null}
                  </div>
                </Reveal>
              </li>
            ))}
      </ul>
    </Section>
  );
}

const figureGrid = 'mt-12 grid grid-cols-2 gap-x-6 gap-y-10 lg:mt-16 lg:grid-cols-4';

export function FiguresSection() {
  const text = usePageText('home.figures');
  const figures = useKeyFigures('home');
  if (figures.isError || (figures.isSuccess && figures.data.length === 0)) return null;
  return (
    <Section tone="alt">
      <TextHeading text={text.data} isLoading={text.isPending} align="center" />
      {figures.isPending ? (
        <div className={figureGrid}>
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="border-l-[3px] border-primary-tint pl-5">
              <Skeleton className="h-12 w-24" />
              <Skeleton className="mt-3 h-4 w-28" />
            </div>
          ))}
        </div>
      ) : (
        <dl className={figureGrid}>
          {figures.data.map((figure) => (
            <div
              key={figure.id}
              className="flex flex-col-reverse border-l-[3px] border-primary pl-5"
            >
              <dt className="mt-2 text-muted">{figure.label}</dt>
              <dd className="text-[2.5rem] leading-none font-bold tracking-tight text-primary sm:text-5xl lg:text-6xl">
                <CountUp value={figure.value} />
              </dd>
            </div>
          ))}
        </dl>
      )}
    </Section>
  );
}

/** The heart of the forum: everyone takes part. The gold prize cards are the eye-catcher. */
export function HackathonTeaser() {
  const text = usePageText('home.hackathon');
  const prizes = useHackathonItems('prize');
  if (!text.isPending && !text.data) return null;
  const image = text.data?.image;

  return (
    <Section tone="dark" className="relative isolate overflow-hidden">
      <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
        <div>
          <TextHeading text={text.data} isLoading={text.isPending} tone="dark" />
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Button to={CTA.register.to} size="lg" icon={arrow}>
              {CTA.register.label}
            </Button>
            <Button to="/hackathon" variant="outline-light" size="lg">
              {UI.howHackathonWorks}
            </Button>
          </div>
        </div>
        {image ? (
          <div className="hidden overflow-hidden rounded-card lg:block">
            <Img
              image={image}
              sizes="(min-width: 1280px) 568px, 45vw"
              className="aspect-[4/3] size-full object-cover"
            />
          </div>
        ) : null}
      </div>

      {prizes.data && prizes.data.length > 0 ? (
        <div className="mt-14 lg:mt-20">
          <h3 className="gold-text text-2xl font-bold sm:text-3xl">{UI.whatYouCanWin}</h3>
          <PrizeCards prizes={prizes.data} headingLevel="h4" className="mt-6" />
        </div>
      ) : null}
    </Section>
  );
}

const speakerGrid = 'grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-4';

export function SpeakersPreview() {
  const text = usePageText('home.speakers');
  const speakers = useSpeakers();
  return (
    <Section decor="bubbles">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <TextHeading text={text.data} isLoading={text.isPending} />
        <Button to="/speakers" variant="ghost" icon={arrow} className="self-start lg:self-auto">
          {UI.seeAllSpeakers}
        </Button>
      </div>
      <div className="mt-12">
        {speakers.isError ? (
          <InlineError onRetry={() => void speakers.refetch()} />
        ) : speakers.isPending ? (
          <div className={speakerGrid}>
            {Array.from({ length: 4 }, (_, i) => (
              <SpeakerCardSkeleton key={i} />
            ))}
          </div>
        ) : speakers.data.length === 0 ? (
          <EmptyState>{UI.empty.speakers}</EmptyState>
        ) : (
          <ul className={speakerGrid}>
            {speakers.data.slice(0, 4).map((speaker, index) => (
              <li key={speaker.id}>
                <Reveal delay={index * 60} className="h-full">
                  <SpeakerCard
                    speaker={speaker}
                    to={`/speakers?speaker=${encodeURIComponent(speaker.slug)}`}
                  />
                </Reveal>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Section>
  );
}

export function GallerySection() {
  const text = usePageText('home.gallery');
  const gallery = useGallery();
  return (
    <Section tone="alt">
      <TextHeading text={text.data} isLoading={text.isPending} />
      <div className="mt-12">
        {gallery.isError ? (
          <InlineError onRetry={() => void gallery.refetch()} />
        ) : gallery.isPending ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="aspect-[3/2] rounded-card" />
            ))}
          </div>
        ) : gallery.data.length === 0 ? (
          <EmptyState>{UI.empty.gallery}</EmptyState>
        ) : (
          <Reveal>
            <GalleryGrid photos={gallery.data.slice(0, 6)} />
          </Reveal>
        )}
      </div>
    </Section>
  );
}

export function FaqSection() {
  const text = usePageText('home.faq');
  const faqs = useFaqs('general');
  return (
    <Section decor="waves">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-16">
        <TextHeading text={text.data} isLoading={text.isPending} />
        <div>
          {faqs.isError ? (
            <InlineError onRetry={() => void faqs.refetch()} />
          ) : faqs.isPending ? (
            <div className="space-y-6">
              {Array.from({ length: 4 }, (_, i) => (
                <Skeleton key={i} className="h-8" />
              ))}
            </div>
          ) : faqs.data.length === 0 ? (
            <EmptyState>{UI.empty.faq}</EmptyState>
          ) : (
            <FaqList faqs={faqs.data} />
          )}
        </div>
      </div>
    </Section>
  );
}

export function ClosingCta() {
  const text = usePageText('home.cta');
  return (
    <CTABanner
      title={text.data?.title || CTA.register.label}
      body={text.data?.body || undefined}
      cta={CTA.register}
    />
  );
}
