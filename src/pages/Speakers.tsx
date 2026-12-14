import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/Button';
import { CTABanner } from '@/components/CTABanner';
import { EmptyState } from '@/components/EmptyState';
import { InlineError } from '@/components/InlineError';
import { PageHero } from '@/components/PageHero';
import { Reveal } from '@/components/Reveal';
import { Section } from '@/components/Section';
import { Seo } from '@/components/Seo';
import { useCta, useT } from '@/features/content/useT';
import { useAgenda } from '@/features/agenda/useAgenda';
import { usePageText } from '@/features/pageTexts/usePageText';
import { SpeakerCard, SpeakerCardSkeleton } from '@/features/speakers/SpeakerCard';
import { sessionsOf } from '@/features/speakers/sessionsOf';
import { SpeakerProfile } from '@/features/speakers/SpeakerProfile';
import { useSpeakers } from '@/features/speakers/useSpeakers';
import { useProfileParam } from '@/lib/useProfileParam';
import { linkProps } from '@/lib/links';

const grid = 'grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-3 lg:grid-cols-4';
const photoSizes =
  '(min-width: 1280px) 276px, (min-width: 1024px) 23vw, (min-width: 768px) 30vw, 46vw';

/**
 * Every speaker. A card opens the speaker's full profile; the profile's URL is
 * `/speakers?speaker=<slug>`, which other pages link to and which the back button closes.
 */
export default function Speakers() {
  const t = useT();
  const registerCta = useCta('register_speakers');
  const hero = usePageText('speakers.hero');
  const closing = usePageText('speakers.cta');
  const speakers = useSpeakers();
  const agenda = useAgenda();
  const profile = useProfileParam('speaker');
  const selected =
    (profile.slug && speakers.data?.find((speaker) => speaker.slug === profile.slug)) || null;

  return (
    <>
      <Seo page="speakers" />
      <PageHero
        text={hero.data}
        isLoading={hero.isPending}
        fallbackTitle="Speakers"
        cta={
          <Button
            {...linkProps(registerCta.href)}
            size="lg"
            icon={<ArrowRight aria-hidden="true" className="size-4" />}
          >
            {registerCta.label}
          </Button>
        }
      />

      <Section decor="bubbles">
        <h2 className="sr-only">{t('speakers.all')}</h2>
        {speakers.isError ? (
          <InlineError onRetry={() => void speakers.refetch()} />
        ) : speakers.isPending ? (
          <div className={grid}>
            {Array.from({ length: 8 }, (_, i) => (
              <SpeakerCardSkeleton key={i} />
            ))}
          </div>
        ) : speakers.data.length === 0 ? (
          <EmptyState>{t('empty.speakers')}</EmptyState>
        ) : (
          <ul className={grid}>
            {speakers.data.map((speaker, index) => (
              <li key={speaker.id}>
                <Reveal delay={(index % 4) * 60} className="h-full">
                  <SpeakerCard
                    speaker={speaker}
                    onSelect={() => profile.open(speaker.slug)}
                    sizes={photoSizes}
                  />
                </Reveal>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <SpeakerProfile
        speaker={selected}
        sessions={selected ? sessionsOf(selected.id, agenda.data) : []}
        onClose={profile.close}
      />

      <CTABanner
        title={closing.data?.title || registerCta.label}
        body={closing.data?.body || undefined}
        cta={registerCta}
      />
    </>
  );
}
