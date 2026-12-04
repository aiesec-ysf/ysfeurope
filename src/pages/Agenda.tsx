import { ArrowRight } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { Button } from '@/components/Button';
import { CTABanner } from '@/components/CTABanner';
import { EmptyState } from '@/components/EmptyState';
import { InlineError } from '@/components/InlineError';
import { PageHero } from '@/components/PageHero';
import { Section } from '@/components/Section';
import { Seo } from '@/components/Seo';
import { Skeleton } from '@/components/Skeleton';
import { TabList, TabPanel } from '@/components/Tabs';
import { CTA, UI } from '@/content/ui';
import { AgendaTimeline } from '@/features/agenda/AgendaTimeline';
import { trackAccent, tracksIn } from '@/features/agenda/slots';
import { useAgenda } from '@/features/agenda/useAgenda';
import { usePageText } from '@/features/pageTexts/usePageText';
import { cn } from '@/lib/cn';
import { formatDay } from '@/lib/format';
import { SESSION_TYPES, type SessionType } from '@/lib/types';

interface ChipOption {
  id: string;
  label: string;
  /** Colour dot, for tracks. */
  dot?: string;
}

/** A row of toggle buttons where exactly one option (or "all") is selected. */
function FilterChips({
  label,
  allLabel,
  options,
  value,
  onChange,
}: {
  label: string;
  allLabel: string;
  options: ChipOption[];
  value: string | null;
  onChange: (id: string | null) => void;
}) {
  const labelId = useId();
  const chip = (id: string | null, content: ReactNode) => {
    const selected = value === id;
    return (
      <button
        key={id ?? 'all'}
        type="button"
        aria-pressed={selected}
        onClick={() => onChange(id)}
        className={cn(
          'inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors',
          selected
            ? 'border-primary bg-primary text-white'
            : 'border-line bg-white/70 text-ink hover:border-primary hover:text-primary-dark',
        )}
      >
        {content}
      </button>
    );
  };

  return (
    <div>
      <p id={labelId} className="text-eyebrow text-primary uppercase">
        {label}
      </p>
      <div role="group" aria-labelledby={labelId} className="mt-3 flex flex-wrap gap-2">
        {chip(null, allLabel)}
        {options.map((option) =>
          chip(
            option.id,
            <>
              {option.dot ? (
                <span
                  aria-hidden="true"
                  className={cn('size-2.5 rounded-full ring-2 ring-white/80', option.dot)}
                />
              ) : null}
              {option.label}
            </>,
          ),
        )}
      </div>
    </div>
  );
}

/**
 * The full programme: pick a day, optionally narrow it to one track or one kind of session.
 * Sessions for everyone always stay visible when filtering by track.
 */
export default function Agenda() {
  const hero = usePageText('agenda.hero');
  const closing = usePageText('agenda.cta');
  const agenda = useAgenda();
  const [dayId, setDayId] = useState<string | null>(null);
  const [trackId, setTrackId] = useState<string | null>(null);
  const [type, setType] = useState<string | null>(null);

  const days = agenda.data?.days ?? [];
  const tracks = agenda.data?.tracks ?? [];
  const activeDay = days.find((day) => day.id === dayId) ?? days[0];
  const sessions = activeDay?.sessions ?? [];

  // Only offer what exists on the selected day; a filter that doesn't apply is ignored.
  const dayTracks = tracksIn(sessions, tracks);
  const dayTypes = SESSION_TYPES.filter(
    (sessionType) =>
      sessionType !== 'break' && sessions.some((session) => session.session_type === sessionType),
  );
  const activeTrack = dayTracks.some((track) => track.id === trackId) ? trackId : null;
  const activeType = dayTypes.some((sessionType) => sessionType === type)
    ? (type as SessionType)
    : null;

  const visible = sessions.filter(
    (session) =>
      (!activeTrack || !session.track_id || session.track_id === activeTrack) &&
      (!activeType || session.session_type === activeType),
  );

  const showAll = () => {
    setTrackId(null);
    setType(null);
  };

  const saveSpot = (
    <Button
      to={CTA.saveSpot.to}
      size="lg"
      icon={<ArrowRight aria-hidden="true" className="size-4" />}
    >
      {CTA.saveSpot.label}
    </Button>
  );

  return (
    <>
      <Seo page="agenda" />
      <PageHero text={hero.data} isLoading={hero.isPending} fallbackTitle="Agenda" cta={saveSpot} />

      <Section decor="ripples">
        {agenda.isError ? (
          <InlineError onRetry={() => void agenda.refetch()} />
        ) : agenda.isPending ? (
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-14">
            <Skeleton className="h-40 rounded-card" />
            <div className="space-y-3">
              <Skeleton className="h-24 rounded-card" />
              <Skeleton className="h-40 rounded-card" />
              <Skeleton className="h-24 rounded-card" />
            </div>
          </div>
        ) : !activeDay ? (
          <EmptyState>{UI.empty.agenda}</EmptyState>
        ) : (
          // grid-cols-1 (min 0) on phones: the swipeable rows must not widen the column.
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-14">
            {/* The day and the filters stay in view while scrolling through a long day. */}
            <div className="space-y-8 lg:sticky lg:top-[calc(var(--spacing-header)+2rem)] lg:self-start">
              <div>
                <p className="text-eyebrow text-primary uppercase">{UI.agenda.day}</p>
                <TabList
                  label={UI.agendaDays}
                  idPrefix="agenda"
                  value={activeDay.id}
                  onChange={setDayId}
                  className="mt-3"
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
              </div>
              {dayTracks.length > 0 ? (
                <FilterChips
                  label={UI.agenda.tracks}
                  allLabel={UI.agenda.allTracks}
                  options={dayTracks.map((track) => ({
                    id: track.id,
                    label: track.name,
                    dot: trackAccent(tracks, track),
                  }))}
                  value={activeTrack}
                  onChange={setTrackId}
                />
              ) : null}
              {dayTypes.length > 1 ? (
                <FilterChips
                  label={UI.agenda.types}
                  allLabel={UI.agenda.allTypes}
                  options={dayTypes.map((sessionType) => ({
                    id: sessionType,
                    label: UI.sessionTypes[sessionType],
                  }))}
                  value={activeType}
                  onChange={setType}
                />
              ) : null}
            </div>

            <TabPanel id={activeDay.id} idPrefix="agenda">
              <h2 className="sr-only">{UI.agenda.programmeFor(formatDay(activeDay.day_date))}</h2>
              {visible.length > 0 ? (
                <AgendaTimeline sessions={visible} tracks={tracks} legend={false} />
              ) : (
                <EmptyState>
                  <p>{UI.agenda.noMatch}</p>
                  <button
                    type="button"
                    onClick={showAll}
                    className="mt-4 inline-flex min-h-11 items-center font-semibold text-primary underline-offset-4 hover:text-primary-dark hover:underline"
                  >
                    {UI.agenda.showAll}
                  </button>
                </EmptyState>
              )}
            </TabPanel>
          </div>
        )}
      </Section>

      <CTABanner
        title={closing.data?.title || CTA.saveSpot.label}
        body={closing.data?.body || undefined}
        cta={CTA.saveSpot}
      />
    </>
  );
}
