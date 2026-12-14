import { ArrowRight, CalendarDays, MapPin } from 'lucide-react';
import { Button } from '@/components/Button';
import { Container } from '@/components/Container';
import { Countdown } from '@/components/Countdown';
import { Highlighted } from '@/components/RichText';
import { Ticker } from '@/components/Ticker';
import { SkeletonText } from '@/components/Skeleton';
import { useCta, useSiteName } from '@/features/content/useT';
import { useEventSettings } from '@/features/settings/useEventSettings';
import { formatDateRange } from '@/lib/format';
import { HERO_IMAGE, imageUrl, srcSetFor } from '@/lib/images';
import { linkProps } from '@/lib/links';

/**
 * The hero photo is read from fixed Storage paths, so it renders (and is preloaded) before
 * the event settings arrive. Phones in portrait get a dedicated portrait crop.
 */
function HeroPicture({ alt, objectPosition }: { alt: string; objectPosition: string }) {
  const { bucket, landscape, portrait } = HERO_IMAGE;
  return (
    <picture>
      <source
        media="(orientation: portrait)"
        sizes="(max-aspect-ratio: 9/16) 56.25vh, 100vw"
        srcSet={srcSetFor(bucket, portrait.path, portrait.widths)}
        width={portrait.width}
        height={portrait.height}
      />
      <img
        loading="eager"
        {...({ fetchpriority: 'high' } as Record<string, string>)}
        width={landscape.width}
        height={landscape.height}
        alt={alt}
        sizes="(max-aspect-ratio: 8/5) 160vh, 100vw"
        srcSet={srcSetFor(bucket, landscape.path, landscape.widths)}
        src={imageUrl(bucket, landscape.path, landscape.widths[0] ?? 960)}
        className="absolute inset-0 -z-20 size-full object-cover"
        style={{ objectPosition }}
      />
    </picture>
  );
}

export function HomeHero() {
  const registerCta = useCta('register');
  const siteName = useSiteName();
  const { data: settings, isPending } = useEventSettings();
  const focal = settings?.hero_image?.focal;
  const objectPosition = focal
    ? `${Math.round(focal.x * 100)}% ${Math.round(focal.y * 100)}%`
    : '50% 50%';
  const date = settings
    ? formatDateRange(settings.starts_at, settings.ends_at, settings.timezone)
    : '';
  const registrationOpen = settings?.registration_open ?? true;
  const noteItems = (settings?.registration_note ?? '')
    .split('·')
    .map((item) => item.trim())
    .filter(Boolean);

  return (
    <section
      aria-labelledby="hero-title"
      className="relative isolate flex min-h-svh flex-col justify-end overflow-hidden bg-ink text-white on-dark"
    >
      <HeroPicture alt={settings?.hero_image?.alt ?? ''} objectPosition={objectPosition} />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-hero-overlay" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-hero-overlay-bottom" />

      {/* Plain block wrapper: the Container keeps its own width rules inside a flex column. */}
      <div>
        {/*
          The bottom padding keeps the cookie banner's room free (--consent-height), and short
          screens tighten the spacing, so the Register button is never under the banner.
        */}
        <Container className="grid grid-cols-1 gap-6 pt-[calc(var(--spacing-header)+var(--announcement-height,0px)+1.5rem)] pb-[calc(2.5rem+var(--consent-height,0px))] sm:gap-8 sm:pt-[calc(var(--spacing-header)+var(--announcement-height,0px)+3rem)] sm:pb-[calc(3.5rem+var(--consent-height,0px))] lg:grid-cols-[minmax(0,1fr)_minmax(0,25rem)] lg:items-end lg:gap-16 lg:pb-20 short:gap-3 short:pt-[calc(var(--spacing-header)+var(--announcement-height,0px)+0.5rem)]">
          <div className="max-w-3xl">
            {isPending ? (
              <SkeletonText lines={1} tone="dark" className="w-40 text-eyebrow" />
            ) : settings?.hero_eyebrow ? (
              <p className="text-eyebrow text-primary-tint uppercase">{settings.hero_eyebrow}</p>
            ) : null}

            <h1 id="hero-title" className="mt-4 text-display short:mt-2">
              {settings?.event_name || siteName}
            </h1>

            {isPending ? (
              <SkeletonText
                lines={2}
                tone="dark"
                className="mt-6 max-w-2xl text-lead short:mt-3 short:text-base"
              />
            ) : settings?.hero_text ? (
              <p className="mt-6 max-w-2xl text-lead text-white/90 short:mt-3 short:text-base">
                <Highlighted
                  text={settings.hero_text}
                  className="bg-transparent font-semibold text-primary-light"
                />
              </p>
            ) : null}

            {date || settings?.city ? (
              <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 font-medium short:mt-3">
                {date ? (
                  <li className="inline-flex items-center gap-2">
                    <CalendarDays aria-hidden="true" className="size-5 text-primary-tint" />
                    {date}
                  </li>
                ) : null}
                {settings?.city ? (
                  <li className="inline-flex items-center gap-2">
                    <MapPin aria-hidden="true" className="size-5 text-primary-tint" />
                    {settings.city}
                  </li>
                ) : null}
              </ul>
            ) : null}
          </div>

          {/*
            What to know before registering ("A · B · C") scrolls above the action card: the
            button, then the countdown. On phones the card has no styling, so the button stays
            above the fold. From lg it sits on the right, its bottom in line with the text column.
          */}
          <div className="w-full max-w-[25rem]">
            {registrationOpen && noteItems.length > 0 ? (
              <Ticker
                items={noteItems}
                className="mb-3 text-eyebrow text-white/90 uppercase short:mb-2"
              />
            ) : null}
            <div className="sm:glass sm:moving-border sm:rounded-card sm:p-7 sm:glass-smoke">
              {registrationOpen ? (
                <Button
                  {...linkProps(registerCta.href)}
                  size="lg"
                  className="w-full"
                  icon={<ArrowRight aria-hidden="true" className="size-4" />}
                >
                  {registerCta.label}
                </Button>
              ) : (
                <p className="rounded-card bg-white/10 px-5 py-4 text-white">
                  {settings?.registration_closed_message}
                </p>
              )}
              <Countdown
                className="mt-6"
                startsAt={settings?.starts_at ?? null}
                endsAt={settings?.ends_at ?? null}
              />
            </div>
          </div>
        </Container>
      </div>
    </section>
  );
}
