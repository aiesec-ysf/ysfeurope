import { useId, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Badge } from '@/components/Badge';
import { UI } from '@/content/ui';
import { cn } from '@/lib/cn';
import { formatTime, formatTimeRange } from '@/lib/format';
import type { AgendaSession, Track } from '@/lib/types';
import { useMediaQuery } from '@/lib/useMediaQuery';
import { toSlots, tracksIn } from './slots';

/** Brand colours only: together with the track's name they tell tracks apart. */
const TRACK_ACCENTS = ['bg-primary', 'bg-ink', 'bg-primary-light', 'bg-primary-dark'] as const;

type Heading = 'h3' | 'h4';

interface AgendaTimelineProps {
  /** One day's sessions, sorted by start time. */
  sessions: AgendaSession[];
  /** All published tracks; the timeline shows the ones these sessions use. */
  tracks: Track[];
  /** Hide descriptions and speakers (Home preview). */
  compact?: boolean;
  headingLevel?: Heading;
}

/**
 * A day as a list of time slots. Sessions for everyone span the full width; parallel sessions
 * sit side by side, one column per track (a swipeable row on phones). The time sits above each
 * slot, so three tracks still fit when the timeline is only half the page wide.
 */
export function AgendaTimeline({
  sessions,
  tracks,
  compact = false,
  headingLevel = 'h3',
}: AgendaTimelineProps) {
  const idPrefix = useId();
  // Below md the parallel sessions are a horizontal scroller: keyboard users need to focus it.
  const swipeable = useMediaQuery('(max-width: 47.99rem)');
  const dayTracks = tracksIn(sessions, tracks);
  const slots = toSlots(sessions, dayTracks);
  const hasTracks = dayTracks.length > 0;
  // Accent by position in the full list, so a track keeps its colour on every day.
  const accentOf = (track: Track) =>
    TRACK_ACCENTS[tracks.indexOf(track) % TRACK_ACCENTS.length] ?? TRACK_ACCENTS[0];

  return (
    <div>
      {hasTracks ? (
        <div className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          <p className="font-semibold text-muted">{UI.agenda.tracks}</p>
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            {dayTracks.map((track) => (
              <li key={track.id} className="inline-flex items-center gap-2 font-semibold">
                <span aria-hidden="true" className={cn('size-2.5 rounded-full', accentOf(track))} />
                {track.name}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <ol className="space-y-5">
        {slots.map((slot) => {
          const parallelCount = slot.byTrack.reduce((count, list) => count + list.length, 0);
          const labelId = `${idPrefix}-${slot.start.replace(/:/g, '')}`;
          return (
            <li key={slot.start}>
              <p id={labelId} className="mb-2 text-sm font-semibold text-primary-dark tabular-nums">
                <time dateTime={slot.start.slice(0, 5)}>{formatTime(slot.start)}</time>
                {parallelCount > 1 ? (
                  <span className="font-medium text-muted">
                    {' · '}
                    {UI.agenda.parallel(parallelCount)}
                  </span>
                ) : null}
              </p>
              <div className="space-y-2.5">
                {slot.plenary.map((session) => (
                  <SessionCard
                    key={session.id}
                    session={session}
                    label={hasTracks ? UI.agenda.everyone : null}
                    compact={compact}
                    heading={headingLevel}
                  />
                ))}
                {parallelCount > 0 ? (
                  // Phones: a swipeable row with the next card peeking in. md+: a column per track.
                  <div
                    role="group"
                    aria-labelledby={labelId}
                    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a row that scrolls must be reachable by keyboard (WCAG 2.1.1); only on phones, where it scrolls.
                    tabIndex={swipeable ? 0 : undefined}
                    className="-mx-4 flex snap-x snap-mandatory scroll-px-4 [scrollbar-width:none] gap-3 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:scroll-px-6 sm:px-6 md:mx-0 md:grid md:grid-cols-[repeat(var(--tracks),minmax(0,1fr))] md:gap-2.5 md:overflow-visible md:px-0 md:pb-0"
                    style={{ '--tracks': dayTracks.length } as CSSProperties}
                  >
                    {slot.byTrack.flatMap((list, column) =>
                      list.map((session) => {
                        const track = dayTracks[column];
                        return (
                          <SessionCard
                            key={session.id}
                            session={session}
                            accent={track ? accentOf(track) : undefined}
                            label={
                              track ? (
                                <>
                                  <span
                                    aria-hidden="true"
                                    className={cn('size-2 rounded-full', accentOf(track))}
                                  />
                                  {track.name}
                                </>
                              ) : null
                            }
                            compact={compact}
                            heading={headingLevel}
                            className="w-[85%] shrink-0 snap-start sm:w-[60%] md:[grid-column-start:var(--column)] md:w-auto"
                            style={{ '--column': column + 1 } as CSSProperties}
                          />
                        );
                      }),
                    )}
                  </div>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

interface SessionCardProps {
  session: AgendaSession;
  /** Small label above the title: the track, or "Everyone". */
  label: ReactNode;
  /** Colour bar of a track session. */
  accent?: string;
  compact: boolean;
  heading: Heading;
  className?: string;
  style?: CSSProperties;
}

function SessionCard({
  session,
  label,
  accent,
  compact,
  heading: Heading,
  className,
  style,
}: SessionCardProps) {
  const meta = [formatTimeRange(session.start_time, session.end_time), session.room]
    .filter(Boolean)
    .join(' · ');

  // Breaks are slim rows: they matter for the rhythm of the day, not as content.
  if (session.session_type === 'break') {
    return (
      <div
        className={cn(
          'flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-card bg-surface-alt/80 px-4 py-2.5 text-sm',
          className,
        )}
        style={style}
      >
        <Heading className="font-semibold text-ink">{session.title}</Heading>
        <span className="text-muted tabular-nums">{meta}</span>
      </div>
    );
  }

  // Glass card; its border starts moving on hover, so a long day isn't busy with motion.
  return (
    <article
      className={cn(
        'glass moving-border-hover overflow-hidden rounded-card p-4 glass-light',
        className,
      )}
      style={style}
    >
      {accent ? (
        <span aria-hidden="true" className={cn('absolute inset-x-0 top-0 h-1', accent)} />
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {label ? (
          <p className="inline-flex items-center gap-1.5 text-[0.6875rem] font-semibold tracking-[0.08em] text-muted uppercase">
            {label}
          </p>
        ) : null}
        <Badge tone={session.session_type}>{UI.sessionTypes[session.session_type]}</Badge>
      </div>
      <Heading
        className={cn('mt-2 leading-snug font-semibold', compact ? 'text-[0.9375rem]' : 'text-lg')}
      >
        {session.title}
      </Heading>
      {!compact && session.description ? (
        <p className="mt-1.5 text-muted">{session.description}</p>
      ) : null}
      <p className="mt-1.5 text-xs text-muted tabular-nums sm:text-sm">{meta}</p>
      {!compact && session.speakers.length > 0 ? (
        <p className="mt-2 text-sm">
          {session.speakers.map((speaker, index) => (
            <span key={speaker.id}>
              {index > 0 ? ', ' : null}
              <Link
                to={`/speakers?speaker=${encodeURIComponent(speaker.slug)}`}
                className="font-medium text-ink underline decoration-primary/40 underline-offset-4 hover:text-primary-dark hover:decoration-primary"
              >
                {speaker.name}
              </Link>
            </span>
          ))}
        </p>
      ) : null}
    </article>
  );
}
