import { Link } from 'react-router';
import { Img } from '@/components/Img';
import { cn } from '@/lib/cn';
import type { SpeakerSummary } from '@/lib/types';

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

/** Shown when a speaker has no photo yet. */
export function InitialsAvatar({ name, className }: { name: string; className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'flex size-full items-center justify-center bg-primary-tint text-4xl font-semibold text-primary-dark',
        className,
      )}
    >
      {initials(name)}
    </div>
  );
}

interface SpeakerCardProps {
  speaker: SpeakerSummary;
  /** Navigate on click (Home preview)… */
  to?: string;
  /** …or open the speaker modal (Speakers page). */
  onSelect?: () => void;
  sizes?: string;
}

/** Photo, name, role and organisation. The whole card is clickable through a stretched link. */
export function SpeakerCard({
  speaker,
  to,
  onSelect,
  sizes = '(min-width: 1280px) 276px, (min-width: 768px) 22vw, 46vw',
}: SpeakerCardProps) {
  const stretched =
    'text-left after:absolute after:inset-0 after:content-[""] focus-visible:outline-none';
  return (
    <article className="group relative rounded-card has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-primary">
      <div className="aspect-[4/5] overflow-hidden rounded-card bg-primary-tint">
        {speaker.photo ? (
          <Img
            image={speaker.photo}
            sizes={sizes}
            className="size-full object-cover transition-transform duration-500 ease-soft group-hover:scale-[1.04]"
          />
        ) : (
          <InitialsAvatar name={speaker.name} />
        )}
      </div>
      <h3 className="mt-4 text-lg leading-snug font-semibold sm:text-xl">
        {to ? (
          <Link to={to} className={stretched}>
            {speaker.name}
          </Link>
        ) : onSelect ? (
          <button type="button" onClick={onSelect} className={stretched}>
            {speaker.name}
          </button>
        ) : (
          speaker.name
        )}
      </h3>
      {speaker.role ? <p className="mt-1 text-sm text-muted">{speaker.role}</p> : null}
      {speaker.organisation ? (
        <p className="text-sm font-semibold text-primary-dark">{speaker.organisation}</p>
      ) : null}
    </article>
  );
}
