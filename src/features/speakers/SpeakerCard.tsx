import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { Img } from '@/components/Img';
import { ProfileLink } from '@/components/ProfileLink';
import { SkeletonText } from '@/components/Skeleton';
import { useT } from '@/features/content/useT';
import { cn } from '@/lib/cn';
import { firstParagraph } from '@/lib/text';
import type { Speaker } from '@/lib/types';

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

/** The organisation's square logo followed by its name. */
export function Organisation({
  speaker,
  size = 'sm',
  className,
}: {
  speaker: Pick<Speaker, 'organisation' | 'organisation_logo'>;
  size?: 'sm' | 'md';
  className?: string;
}) {
  if (!speaker.organisation) return null;
  const logo = speaker.organisation_logo;
  return (
    <p
      className={cn(
        'flex items-center font-semibold text-ink',
        size === 'md' ? 'gap-3' : 'gap-2.5 text-sm',
        className,
      )}
    >
      {logo ? (
        <span
          className={cn(
            'flex shrink-0 items-center justify-center overflow-hidden rounded-md border border-line bg-white p-0.5',
            size === 'md' ? 'size-10' : 'size-7',
          )}
        >
          {/* The name is right next to it, so the logo needs no text alternative of its own. */}
          <Img
            image={logo}
            alt=""
            sizes={size === 'md' ? '40px' : '28px'}
            className="size-full object-contain"
          />
        </span>
      ) : null}
      <span className="min-w-0">{speaker.organisation}</span>
    </p>
  );
}

/** The card's shape while speakers load. */
export function SpeakerCardSkeleton() {
  return (
    <div aria-hidden="true" className="overflow-hidden rounded-card border border-line bg-white/60">
      <div className="aspect-[4/5] animate-pulse bg-primary-tint/70" />
      <SkeletonText lines={3} className="m-4 sm:m-5" />
    </div>
  );
}

interface SpeakerCardProps {
  speaker: Speaker;
  /** Navigate on click (Home preview)… */
  to?: string;
  /** …or open the speaker's profile (Speakers page). */
  onSelect?: () => void;
  sizes?: string;
}

/**
 * A glass card: photo, then the name with a LinkedIn link, the job title and the organisation
 * with its logo. The name is the card's link or button; it stretches over the whole card. With
 * a mouse (or keyboard focus) the border lights up in moving neon purple and a small card with
 * the start of the bio slides up over the photo.
 */
export function SpeakerCard({
  speaker,
  to,
  onSelect,
  sizes = '(min-width: 1280px) 276px, (min-width: 768px) 22vw, 46vw',
}: SpeakerCardProps) {
  const t = useT();
  const stretched =
    'text-left after:absolute after:inset-0 after:rounded-card after:content-[""] focus-visible:outline-none';
  const interactive = Boolean(to || onSelect);
  const teaser = firstParagraph(speaker.bio);

  return (
    <article
      className={cn(
        'group glass flex h-full flex-col rounded-card glass-light has-[[data-card-action]:focus-visible]:outline-3 has-[[data-card-action]:focus-visible]:outline-offset-4 has-[[data-card-action]:focus-visible]:outline-primary',
        interactive && 'hover-neon',
      )}
    >
      <div className="relative aspect-[4/5] overflow-hidden rounded-t-card bg-primary-tint">
        {speaker.photo ? (
          <Img
            image={speaker.photo}
            sizes={sizes}
            className="size-full object-cover transition-transform duration-500 ease-soft group-hover:scale-[1.04]"
          />
        ) : (
          <InitialsAvatar name={speaker.name} />
        )}
        {interactive ? (
          // Hover preview. Screen readers skip it: the profile it leads to has the full text.
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-2.5 bottom-2.5 translate-y-[calc(100%_+_0.625rem)] opacity-0 transition-[translate,opacity] duration-500 ease-soft group-hover:translate-y-0 group-hover:opacity-100 group-has-[[data-card-action]:focus-visible]:translate-y-0 group-has-[[data-card-action]:focus-visible]:opacity-100"
          >
            <div className="glass rounded-[10px] p-4 [--glass-fill:rgb(255_255_255/0.86)]">
              {teaser ? (
                <p className="line-clamp-4 text-sm leading-relaxed text-ink">{teaser}</p>
              ) : null}
              <p
                className={cn(
                  'inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.08em] text-primary-dark uppercase',
                  teaser && 'mt-3',
                )}
              >
                {t('speakers.view_profile')}
                <ArrowRight className="size-3.5" />
              </p>
            </div>
          </div>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-start gap-1.5">
          <h3 className="min-w-0 text-lg leading-snug font-semibold sm:text-xl">
            {to ? (
              <Link to={to} data-card-action="" className={stretched}>
                {speaker.name}
              </Link>
            ) : onSelect ? (
              <button type="button" onClick={onSelect} data-card-action="" className={stretched}>
                {speaker.name}
              </button>
            ) : (
              speaker.name
            )}
          </h3>
          {speaker.linkedin_url ? (
            // Above the stretched link, so a click opens LinkedIn rather than the profile.
            <ProfileLink
              kind="linkedin"
              href={speaker.linkedin_url}
              label={t('speakers.on_linkedin', { name: speaker.name })}
              className="relative z-10 sm:mt-px"
            />
          ) : null}
        </div>
        {speaker.role ? <p className="mt-1 text-sm text-muted">{speaker.role}</p> : null}
        {/* At the bottom, so the organisations line up along a row of cards. */}
        <Organisation speaker={speaker} className="mt-auto pt-3" />
      </div>
    </article>
  );
}
