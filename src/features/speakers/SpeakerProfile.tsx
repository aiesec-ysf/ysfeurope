import { ArrowRight } from 'lucide-react';
import { useId } from 'react';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Img } from '@/components/Img';
import { Modal } from '@/components/Modal';
import { ProfileLink } from '@/components/ProfileLink';
import { RichText } from '@/components/RichText';
import { useT } from '@/features/content/useT';
import { formatDay, formatTimeRange } from '@/lib/format';
import type { Speaker } from '@/lib/types';
import type { SpeakerSession } from './sessionsOf';
import { InitialsAvatar, Organisation } from './SpeakerCard';

interface SpeakerProfileProps {
  /** The speaker to show; null closes the profile. */
  speaker: Speaker | null;
  sessions: SpeakerSession[];
  onClose: () => void;
}

/**
 * A speaker's full profile in a modal: photo, name with their profiles elsewhere, job title,
 * organisation, bio and the sessions they speak at. On phones the photo shrinks to a thumbnail
 * next to the name, so the bio starts above the fold.
 */
export function SpeakerProfile({ speaker, sessions, onClose }: SpeakerProfileProps) {
  const t = useT();
  const titleId = useId();

  return (
    <Modal open={speaker !== null} onClose={onClose} labelledBy={titleId} size="lg">
      {speaker ? (
        <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-4 gap-y-6 [grid-template-areas:'photo_head'_'body_body'] sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:grid-rows-[auto_1fr] sm:gap-x-8 sm:[grid-template-areas:'photo_head'_'photo_body']">
          <div className="[grid-area:photo]">
            <div className="aspect-[4/5] overflow-hidden rounded-card bg-primary-tint">
              {speaker.photo ? (
                <Img
                  image={speaker.photo}
                  sizes="(min-width: 640px) 280px, 88px"
                  className="size-full object-cover"
                />
              ) : (
                <InitialsAvatar name={speaker.name} className="text-2xl sm:text-5xl" />
              )}
            </div>
          </div>

          {/* Right padding keeps long names clear of the close button. */}
          <div className="self-center pr-10 [grid-area:head] sm:self-start sm:pt-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <h2 id={titleId} className="text-xl leading-tight font-semibold sm:text-[1.75rem]">
                {speaker.name}
              </h2>
              <div className="-mx-1.5 flex items-center">
                {speaker.linkedin_url ? (
                  <ProfileLink
                    kind="linkedin"
                    href={speaker.linkedin_url}
                    label={t('speakers.on_linkedin', { name: speaker.name })}
                    size="md"
                  />
                ) : null}
                {speaker.instagram_url ? (
                  <ProfileLink
                    kind="instagram"
                    href={speaker.instagram_url}
                    label={t('speakers.on_instagram', { name: speaker.name })}
                    size="md"
                  />
                ) : null}
                {speaker.website_url ? (
                  <ProfileLink
                    kind="website"
                    href={speaker.website_url}
                    label={t('speakers.website', { name: speaker.name })}
                    size="md"
                  />
                ) : null}
              </div>
            </div>
            {speaker.role ? <p className="mt-2 text-muted">{speaker.role}</p> : null}
            <Organisation speaker={speaker} size="md" className="mt-4" />
          </div>

          <div className="[grid-area:body]">
            {speaker.bio ? <RichText text={speaker.bio} className="text-muted" /> : null}

            {sessions.length > 0 ? (
              <div className="mt-8 border-t border-line pt-6">
                <h3 className="text-eyebrow text-primary uppercase">{t('speakers.speaking_at')}</h3>
                <ul className="mt-4 space-y-3">
                  {sessions.map(({ session, day, track }) => (
                    <li key={session.id} className="rounded-card bg-surface-alt px-4 py-3.5">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <Badge tone={session.session_type}>
                          {t(`session_type.${session.session_type}`)}
                        </Badge>
                        {track ? (
                          <span className="text-xs font-semibold text-muted">{track.name}</span>
                        ) : null}
                      </div>
                      <p className="mt-2 leading-snug font-semibold">{session.title}</p>
                      <p className="mt-1 text-sm text-muted tabular-nums">
                        {[
                          formatDay(day.day_date),
                          formatTimeRange(session.start_time, session.end_time),
                          session.room,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </li>
                  ))}
                </ul>
                <Button
                  to="/agenda"
                  variant="ghost"
                  className="mt-2"
                  icon={<ArrowRight aria-hidden="true" className="size-4" />}
                >
                  {t('speakers.full_agenda')}
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
