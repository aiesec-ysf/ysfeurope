import { ArrowRight, CalendarDays, ExternalLink, MapPin, Users } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/Button';
import { HighlightCard } from '@/components/Card';
import { CountUp } from '@/components/CountUp';
import { CTABanner } from '@/components/CTABanner';
import { EmptyState } from '@/components/EmptyState';
import { Img } from '@/components/Img';
import { InlineError } from '@/components/InlineError';
import { LogoStrip } from '@/components/LogoStrip';
import { Reveal } from '@/components/Reveal';
import { RichText } from '@/components/RichText';
import { Section } from '@/components/Section';
import { Skeleton, SkeletonText } from '@/components/Skeleton';
import { SplitLayout } from '@/components/SplitLayout';
import { TabList, TabPanel } from '@/components/Tabs';
import { TextHeading } from '@/components/TextHeading';
import { CTA, UI } from '@/content/ui';
import { AgendaTimeline } from '@/features/agenda/AgendaTimeline';
import { useAgenda } from '@/features/agenda/useAgenda';
import { FaqList } from '@/features/faqs/FaqList';
import { useFaqs } from '@/features/faqs/useFaqs';
import { GalleryGrid } from '@/features/gallery/GalleryGrid';
import { useGallery } from '@/features/gallery/useGallery';
import { useHackathonItems } from '@/features/hackathon/useHackathonItems';
import { useKeyFigures } from '@/features/keyFigures/useKeyFigures';
import { usePageText } from '@/features/pageTexts/usePageText';
import { usePartners } from '@/features/partners/usePartners';
import { useEventSettings } from '@/features/settings/useEventSettings';
import { SpeakerCard } from '@/features/speakers/SpeakerCard';
import { useSpeakers } from '@/features/speakers/useSpeakers';
import { cn } from '@/lib/cn';
import { formatClock, formatDateRange, formatDay } from '@/lib/format';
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
                      'glass flex h-full moving-border flex-col rounded-card p-8 text-white on-dark sm:p-10',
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

/**
 * The heart of the forum: everyone takes part. Explains how teams of five are formed and
 * what teams can win, with registration as the next step.
 */
export function HackathonTeaser() {
  const text = usePageText('home.hackathon');
  const steps = useHackathonItems('step');
  const prizes = useHackathonItems('prize');
  if (!text.isPending && !text.data) return null;
  const image = text.data?.image;

  return (
    <Section tone="dark">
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

      {steps.data && steps.data.length > 0 ? (
        <ol className="mt-14 grid gap-4 md:grid-cols-3 lg:mt-20">
          {steps.data.map((step, index) => (
            <li key={step.id}>
              <Reveal delay={index * 80} className="h-full">
                <div className="glass h-full moving-border rounded-card p-6 glass-dark sm:p-7">
                  <span
                    aria-hidden="true"
                    className="text-4xl leading-none font-bold text-primary-light tabular-nums"
                  >
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <h3 className="mt-5 text-h3 text-white">{step.title}</h3>
                  {step.description ? (
                    <p className="mt-2 text-white/80">{step.description}</p>
                  ) : null}
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      ) : null}

      {prizes.data && prizes.data.length > 0 ? (
        <div className="mt-14 lg:mt-16">
          <h3 className="text-eyebrow text-primary-tint uppercase">{UI.whatYouCanWin}</h3>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {prizes.data.map((prize) => (
              <li key={prize.id} className="glass moving-border rounded-card p-5 glass-violet">
                <p className="text-lg font-semibold text-white">{prize.title}</p>
                {prize.subtitle ? (
                  <p className="mt-1 text-sm text-white/85">{prize.subtitle}</p>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </Section>
  );
}

export function AgendaPreview() {
  const text = usePageText('home.agenda');
  const agenda = useAgenda();
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const days = agenda.data?.days ?? [];
  const activeId = selectedDay ?? days[0]?.id ?? '';
  const activeDay = days.find((day) => day.id === activeId);

  return (
    <Section decor="ripples">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <div>
          <TextHeading text={text.data} isLoading={text.isPending} />
          <Button to="/agenda" variant="secondary" icon={arrow} className="mt-8">
            {UI.seeFullAgenda}
          </Button>
        </div>
        <div>
          {agenda.isError ? (
            <InlineError onRetry={() => void agenda.refetch()} />
          ) : agenda.isPending ? (
            <div className="space-y-4">
              <Skeleton className="h-14 w-72" />
              <Skeleton className="h-24 rounded-card" />
              <div className="grid gap-2.5 md:grid-cols-3">
                {Array.from({ length: 3 }, (_, i) => (
                  <Skeleton key={i} className="h-36 rounded-card" />
                ))}
              </div>
            </div>
          ) : days.length === 0 ? (
            <EmptyState>{UI.empty.agenda}</EmptyState>
          ) : (
            <>
              <TabList
                label={UI.agendaDays}
                idPrefix="home-agenda"
                value={activeId}
                onChange={setSelectedDay}
                items={days.map((day) => ({
                  id: day.id,
                  label: (
                    <>
                      <span className="block">{day.label || formatDay(day.day_date)}</span>
                      <span className="block text-xs font-medium opacity-80">
                        {formatDay(day.day_date)}
                      </span>
                    </>
                  ),
                }))}
              />
              {activeDay ? (
                <TabPanel id={activeDay.id} idPrefix="home-agenda" className="mt-8">
                  <AgendaTimeline
                    compact
                    sessions={activeDay.sessions}
                    tracks={agenda.data.tracks}
                  />
                </TabPanel>
              ) : null}
            </>
          )}
        </div>
      </div>
    </Section>
  );
}

const speakerGrid = 'grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-4';

export function SpeakersPreview() {
  const text = usePageText('home.speakers');
  const speakers = useSpeakers();
  return (
    <Section tone="alt">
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
              <div key={i}>
                <Skeleton className="aspect-[4/5] rounded-card" />
                <SkeletonText lines={2} className="mt-4" />
              </div>
            ))}
          </div>
        ) : speakers.data.length === 0 ? (
          <EmptyState>{UI.empty.speakers}</EmptyState>
        ) : (
          <ul className={speakerGrid}>
            {speakers.data.slice(0, 4).map((speaker, index) => (
              <li key={speaker.id}>
                <Reveal delay={index * 60}>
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

export function PracticalInfo() {
  const text = usePageText('home.practical');
  const { data: settings, isPending } = useEventSettings();
  const date = settings
    ? formatDateRange(settings.starts_at, settings.ends_at, settings.timezone)
    : '';
  const doorsOpen = settings?.starts_at ? formatClock(settings.starts_at, settings.timezone) : '';
  const icon = 'size-7';

  return (
    <Section decor="bubbles">
      <TextHeading text={text.data} isLoading={text.isPending} withBody={false} />
      <ul className="mt-12 grid gap-6 md:grid-cols-3">
        <li>
          <HighlightCard
            icon={<CalendarDays aria-hidden="true" className={icon} />}
            title={UI.practical.when}
          >
            {isPending ? (
              <SkeletonText lines={2} />
            ) : (
              <>
                <p className="font-semibold text-ink">{date}</p>
                {doorsOpen ? <p>{UI.practical.doorsOpen(doorsOpen)}</p> : null}
              </>
            )}
          </HighlightCard>
        </li>
        <li>
          <HighlightCard
            icon={<MapPin aria-hidden="true" className={icon} />}
            title={UI.practical.where}
          >
            {isPending ? (
              <SkeletonText lines={2} />
            ) : (
              <>
                <p className="font-semibold text-ink">{settings?.venue_name}</p>
                {settings?.venue_address ? <p>{settings.venue_address}</p> : null}
                {settings?.venue_map_url ? (
                  <a
                    href={settings.venue_map_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex min-h-11 items-center gap-2 font-semibold text-primary hover:text-primary-dark"
                  >
                    {UI.openInMaps}
                    <ExternalLink aria-hidden="true" className="size-4" />
                  </a>
                ) : null}
              </>
            )}
          </HighlightCard>
        </li>
        <li>
          <HighlightCard
            icon={<Users aria-hidden="true" className={icon} />}
            title={UI.practical.who}
          >
            {text.isPending ? <SkeletonText lines={3} /> : <p>{text.data?.body}</p>}
          </HighlightCard>
        </li>
      </ul>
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
