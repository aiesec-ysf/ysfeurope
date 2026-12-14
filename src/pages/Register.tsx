import { CalendarDays, MapPin } from 'lucide-react';
import { PageHero } from '@/components/PageHero';
import { RichText } from '@/components/RichText';
import { Section } from '@/components/Section';
import { Seo } from '@/components/Seo';
import { usePageText } from '@/features/pageTexts/usePageText';
import { RegistrationForm } from '@/features/registration/RegistrationForm';
import { useEventSettings } from '@/features/settings/useEventSettings';
import { formatDateRange } from '@/lib/format';

/** Who can join, and when and where: next to the form on desktop, above it on phones. */
function RegisterInfo() {
  const info = usePageText('register.info');
  const { data: settings } = useEventSettings();
  const date = settings
    ? formatDateRange(settings.starts_at, settings.ends_at, settings.timezone)
    : '';
  const place = [settings?.venue_name, settings?.city].filter(Boolean).join(', ');

  return (
    <aside className="lg:sticky lg:top-[calc(var(--spacing-header)+2rem)] lg:order-last lg:self-start">
      {info.data ? (
        <>
          {info.data.eyebrow ? (
            <p className="text-eyebrow text-primary uppercase">{info.data.eyebrow}</p>
          ) : null}
          {info.data.title ? <h2 className="mt-3 text-h3">{info.data.title}</h2> : null}
          {info.data.body ? <RichText text={info.data.body} className="mt-5 text-muted" /> : null}
        </>
      ) : null}
      {date || place ? (
        <ul className="mt-8 space-y-3 border-t border-line pt-6 font-medium">
          {date ? (
            <li className="flex items-center gap-3">
              <CalendarDays aria-hidden="true" className="size-5 shrink-0 text-primary" />
              {date}
            </li>
          ) : null}
          {place ? (
            <li className="flex items-center gap-3">
              <MapPin aria-hidden="true" className="size-5 shrink-0 text-primary" />
              {place}
            </li>
          ) : null}
        </ul>
      ) : null}
    </aside>
  );
}

/** The registration page: forum and hackathon in one form. */
export default function Register() {
  const hero = usePageText('register.hero');
  return (
    <>
      <Seo page="register" />
      <PageHero text={hero.data} isLoading={hero.isPending} fallbackTitle="Register" />
      <Section tone="alt">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,21rem)] lg:gap-16">
          <RegisterInfo />
          <div className="min-w-0">
            <RegistrationForm />
          </div>
        </div>
      </Section>
    </>
  );
}
