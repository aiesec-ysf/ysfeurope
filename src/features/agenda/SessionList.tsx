import { Clock, MapPin } from 'lucide-react';
import { Link } from 'react-router';
import { Badge } from '@/components/Badge';
import { UI } from '@/content/ui';
import { formatTimeRange } from '@/lib/format';
import type { AgendaSession } from '@/lib/types';

interface SessionListProps {
  sessions: AgendaSession[];
  /** Hide descriptions (Home preview). */
  compact?: boolean;
  headingLevel?: 'h3' | 'h4';
}

/** Vertical timeline of sessions: time, type badge, title, speakers and room. */
export function SessionList({
  sessions,
  compact = false,
  headingLevel: Heading = 'h3',
}: SessionListProps) {
  return (
    <ol className="relative ml-1.5 border-l-2 border-primary-tint">
      {sessions.map((session) => (
        <li key={session.id} className="relative pb-8 pl-6 last:pb-0 sm:pl-8">
          <span
            aria-hidden="true"
            className="absolute top-1.5 -left-[0.5625rem] size-4 rounded-full border-[3px] border-primary bg-white"
          />
          <div className="grid gap-2 sm:grid-cols-[8.5rem_1fr] sm:gap-6">
            <p className="flex items-center gap-2 font-semibold text-primary-dark tabular-nums">
              <Clock aria-hidden="true" className="size-4 sm:hidden" />
              <time dateTime={session.start_time.slice(0, 5)}>
                {formatTimeRange(session.start_time, session.end_time)}
              </time>
            </p>
            <div>
              <Badge tone={session.session_type}>{UI.sessionTypes[session.session_type]}</Badge>
              <Heading className="mt-2 text-lg leading-snug font-semibold">{session.title}</Heading>
              {!compact && session.description ? (
                <p className="mt-1.5 text-muted">{session.description}</p>
              ) : null}
              {session.speakers.length > 0 || session.room ? (
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
                  {session.speakers.length > 0 ? (
                    <p>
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
                  {session.room ? (
                    <p className="inline-flex items-center gap-1.5">
                      <MapPin aria-hidden="true" className="size-4" />
                      {session.room}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
