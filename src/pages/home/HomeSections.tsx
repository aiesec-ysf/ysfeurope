import { ArrowRight, CalendarDays, ExternalLink, MapPin, Users } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/Button';
import { HighlightCard } from '@/components/Card';
import { CTABanner } from '@/components/CTABanner';
import { EmptyState } from '@/components/EmptyState';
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
import { SessionList } from '@/features/agenda/SessionList';
import { useAgenda } from '@/features/agenda/useAgenda';
import { FaqList } from '@/features/faqs/FaqList';
import { useFaqs } from '@/features/faqs/useFaqs';
import { GalleryGrid } from '@/features/gallery/GalleryGrid';
import { useGallery } from '@/features/gallery/useGallery';
import { useKeyFigures } from '@/features/keyFigures/useKeyFigures';
import { usePageText } from '@/features/pageTexts/usePageText';
import { usePartners } from '@/features/partners/usePartners';
import { useEventSettings } from '@/features/settings/useEventSettings';
import { SpeakerCard } from '@/features/speakers/SpeakerCard';
import { useSpeakers } from '@/features/speakers/useSpeakers';
import { formatClock, formatDateRange, formatDay } from '@/lib/format';

const arrow = <ArrowRight aria-hidden="true" className="size-4" />;

/** Logos of main, gold and silver partners on a white band under the hero. */
export function PartnerStrip() {
  const partners = usePartners();
  const text = usePageText('home.partners');
  if (partners.isError) return null;
  const featured = (partners.data ?? [])
    .filter((partner) => partner.tier !== 'community')
    .slice(0, 10);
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

const figureGrid = 'mt-12 grid grid-cols-2 gap-x-6 gap-y-10 lg:mt-16 lg:grid-cols-4';

export function FiguresSection() {
  const text = usePageText('home.figures');
  const figures = useKeyFigures('home');
  if (figures.isError || (figures.isSuccess && figures.data.length === 0)) return null;
  return (
    <Section>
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
        <Reveal>
          <dl className={figureGrid}>
            {figures.data.map((figure) => (
              <div
                key={figure.id}
                className="flex flex-col-reverse border-l-[3px] border-primary pl-5"
              >
                <dt className="mt-2 text-muted">{figure.label}</dt>
                <dd className="text-[2.5rem] leading-none font-bold tracking-tight text-primary sm:text-5xl lg:text-6xl">
                  {figure.value}
                </dd>
              </div>
            ))}
          </dl>
        </Reveal>
      )}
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

export function AgendaPreview() {
  const text = usePageText('home.agenda');
  const agenda = useAgenda();
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const days = agenda.data ?? [];
  const activeId = selectedDay ?? days[0]?.id ?? '';
  const activeDay = days.find((day) => day.id === activeId);

  return (
    <Section>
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
            <div className="space-y-8">
              <Skeleton className="h-14 w-72" />
              <SkeletonText lines={4} />
              <SkeletonText lines={4} />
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
                  <SessionList
                    compact
                    sessions={activeDay.sessions
                      .filter((session) => session.session_type !== 'break')
                      .slice(0, 5)}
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

export function HackathonTeaser() {
  const text = usePageText('home.hackathon');
  if (!text.isPending && !text.data) return null;
  return (
    <Section tone="alt">
      <SplitLayout image={text.data?.image} imageSide="right" isLoading={text.isPending}>
        <Reveal>
          <TextHeading text={text.data} isLoading={text.isPending} withBody={false} />
          {text.data?.body ? <RichText text={text.data.body} className="mt-6 text-muted" /> : null}
          <Button to="/hackathon" variant="secondary" icon={arrow} className="mt-8">
            {UI.discoverHackathon}
          </Button>
        </Reveal>
      </SplitLayout>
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
    <Section>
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
    <Section>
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
