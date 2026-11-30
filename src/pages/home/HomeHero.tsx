import { ArrowRight, CalendarDays, MapPin } from 'lucide-react';
import { Button } from '@/components/Button';
import { Container } from '@/components/Container';
import { Countdown } from '@/components/Countdown';
import { Highlighted } from '@/components/RichText';
import { SkeletonText } from '@/components/Skeleton';
import { SITE_NAME } from '@/content/seo';
import { CTA } from '@/content/ui';
import { useEventSettings } from '@/features/settings/useEventSettings';
import { formatDateRange } from '@/lib/format';
import { HERO_IMAGE, imageUrl, srcSetFor } from '@/lib/images';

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
        <Container className="grid gap-8 pt-[calc(var(--spacing-header)+3rem)] pb-10 sm:pb-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,25rem)] lg:items-end lg:gap-16 lg:pb-20">
          <div className="max-w-3xl">
            {isPending ? (
              <SkeletonText lines={1} tone="dark" className="w-40 text-eyebrow" />
            ) : settings?.hero_eyebrow ? (
              <p className="text-eyebrow text-primary-tint uppercase">{settings.hero_eyebrow}</p>
            ) : null}

            <h1 id="hero-title" className="mt-4 text-display">
              {settings?.event_name || SITE_NAME}
            </h1>

            {isPending ? (
              <SkeletonText lines={2} tone="dark" className="mt-6 max-w-2xl text-lead" />
            ) : settings?.hero_text ? (
              <p className="mt-6 max-w-2xl text-lead text-white/90">
                <Highlighted
                  text={settings.hero_text}
                  className="font-semibold text-primary-light"
                />
              </p>
            ) : null}

            {date || settings?.city ? (
              <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 font-medium">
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
            The action card: the button first, then what to know before registering, then the
            countdown. On phones it has no card styling, so the button stays above the fold.
            From lg it sits on the right, its bottom in line with the text column.
          */}
          <div className="w-full max-w-[25rem] sm:glass sm:moving-border sm:rounded-card sm:p-7 sm:glass-smoke">
            {registrationOpen ? (
              <>
                <Button
                  to={CTA.register.to}
                  size="lg"
                  className="w-full"
                  icon={<ArrowRight aria-hidden="true" className="size-4" />}
                >
                  {CTA.register.label}
                </Button>
                {noteItems.length > 0 ? (
                  // "A · B · C" becomes small chips, so a wrap never leaves a dangling "·".
                  <ul className="mt-3 flex flex-wrap justify-center gap-1.5">
                    {noteItems.map((item) => (
                      <li
                        key={item}
                        className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-white/90"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </>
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
        </Container>
      </div>
    </section>
  );
}
