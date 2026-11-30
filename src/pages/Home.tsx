import { Helmet } from 'react-helmet-async';
import { Seo } from '@/components/Seo';
import { useEventSettings } from '@/features/settings/useEventSettings';
import { env } from '@/lib/env';
import { HERO_IMAGE, imageUrl } from '@/lib/images';
import { plainText } from '@/lib/text';
import type { EventSettings } from '@/lib/types';
import { HomeHero } from './home/HomeHero';
import {
  AboutSection,
  AgendaPreview,
  ClosingCta,
  FaqSection,
  FiguresSection,
  GallerySection,
  HackathonTeaser,
  PartnerStrip,
  PracticalInfo,
  SpeakersPreview,
  ThemesSection,
} from './home/HomeSections';

/** schema.org Event data so search engines can show the forum as an event. */
function EventJsonLd({ settings }: { settings: EventSettings }) {
  if (!settings.starts_at) return null;
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: settings.event_name,
    description: plainText(settings.hero_text),
    startDate: settings.starts_at,
    endDate: settings.ends_at ?? settings.starts_at,
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    image: [imageUrl(HERO_IMAGE.bucket, HERO_IMAGE.landscape.path, 1600)],
    location: {
      '@type': 'Place',
      name: settings.venue_name || settings.city,
      address: {
        '@type': 'PostalAddress',
        streetAddress: settings.venue_address || undefined,
        addressLocality: settings.city,
      },
    },
    organizer: settings.organisers.map((organiser) => ({
      '@type': 'Organization',
      name: organiser.name,
      url: organiser.url || undefined,
    })),
    offers: {
      '@type': 'Offer',
      price: 0,
      priceCurrency: 'EUR',
      availability: settings.registration_open
        ? 'https://schema.org/InStock'
        : 'https://schema.org/SoldOut',
      url: `${env.siteUrl}/register`,
    },
  };
  // Escape "<" so text typed in the admin panel can never close the <script> tag.
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return (
    <Helmet>
      <script type="application/ld+json">{json}</script>
    </Helmet>
  );
}

export default function Home() {
  const { data: settings } = useEventSettings();
  return (
    <>
      <Seo page="home" />
      {settings ? <EventJsonLd settings={settings} /> : null}
      <HomeHero />
      <PartnerStrip />
      <AboutSection />
      <ThemesSection />
      <FiguresSection />
      <HackathonTeaser />
      <AgendaPreview />
      <SpeakersPreview />
      <PracticalInfo />
      <GallerySection />
      <FaqSection />
      <ClosingCta />
    </>
  );
}
