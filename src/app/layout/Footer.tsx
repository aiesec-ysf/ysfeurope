import { Mail } from 'lucide-react';
import { Fragment } from 'react';
import { Link } from 'react-router';
import { Container } from '@/components/Container';
import { FacebookIcon, InstagramIcon, LinkedinIcon } from '@/components/icons';
import { Logo } from '@/components/Logo';
import { Highlighted } from '@/components/RichText';
import { SITE_NAME } from '@/content/seo';
import { CTA, NAV_LINKS, UI } from '@/content/ui';
import { useEventSettings } from '@/features/settings/useEventSettings';
import type { Organiser } from '@/lib/types';

const YEAR = new Date().getFullYear();

const TAKE_PART = [
  CTA.register,
  { label: UI.howHackathonWorks, to: '/hackathon' },
  CTA.becomePartner,
] as const;

/** "A, B and C", with each organiser linked to its website when it has one. */
function OrganiserList({ organisers }: { organisers: Organiser[] }) {
  return organisers.map((organiser, index) => (
    <Fragment key={organiser.name}>
      {index === 0 ? null : index === organisers.length - 1 ? ' and ' : ', '}
      {organiser.url ? (
        <a
          href={organiser.url}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-white underline decoration-white/30 underline-offset-4 hover:decoration-white"
        >
          {organiser.name}
        </a>
      ) : (
        <span className="font-semibold text-white">{organiser.name}</span>
      )}
    </Fragment>
  ));
}

export function Footer() {
  const { data: settings } = useEventSettings();
  const organisers = settings?.organisers ?? [];

  const socials = [
    { label: 'Instagram', url: settings?.instagram_url, Icon: InstagramIcon },
    { label: 'LinkedIn', url: settings?.linkedin_url, Icon: LinkedinIcon },
    { label: 'Facebook', url: settings?.facebook_url, Icon: FacebookIcon },
  ].filter((social): social is typeof social & { url: string } => Boolean(social.url));

  const linkClass =
    'inline-flex min-h-11 items-center text-white/80 transition-colors hover:text-white sm:min-h-9';

  return (
    <footer className="bg-ink text-white on-dark">
      <Container className="grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1.4fr] lg:py-20">
        <div>
          <Logo tone="white" />
          {settings?.hero_text ? (
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/75">
              <Highlighted
                text={settings.hero_text}
                className="bg-transparent font-semibold text-white"
              />
            </p>
          ) : null}
          {organisers.length > 0 ? (
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/75">
              {organisers.length > 1 ? UI.footer.coOrganisedBy : UI.footer.organisedBy}{' '}
              <OrganiserList organisers={organisers} />.
            </p>
          ) : null}
        </div>

        <nav aria-label={UI.footer.explore}>
          <h2 className="text-eyebrow text-primary-light uppercase">{UI.footer.explore}</h2>
          <ul className="mt-4 space-y-1">
            {NAV_LINKS.map((link) => (
              <li key={link.to}>
                <Link to={link.to} className={linkClass}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label={UI.footer.takePart}>
          <h2 className="text-eyebrow text-primary-light uppercase">{UI.footer.takePart}</h2>
          <ul className="mt-4 space-y-1">
            {TAKE_PART.map((link) => (
              <li key={link.to}>
                <Link to={link.to} className={linkClass}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          {settings?.contact_email ? (
            <>
              <h2 className="text-eyebrow text-primary-light uppercase">{UI.footer.contact}</h2>
              <a
                href={`mailto:${settings.contact_email}`}
                className={`${linkClass} mt-3 gap-2 text-sm`}
              >
                <Mail aria-hidden="true" className="size-4 shrink-0" />
                {/* A long address wraps after the @ first, and mid-word only if still too long. */}
                <span className="[overflow-wrap:anywhere]">
                  {settings.contact_email.slice(0, settings.contact_email.indexOf('@') + 1)}
                  <wbr />
                  {settings.contact_email.slice(settings.contact_email.indexOf('@') + 1)}
                </span>
              </a>
            </>
          ) : null}
          {socials.length > 0 ? (
            <>
              <h2 className="mt-8 text-eyebrow text-primary-light uppercase">{UI.footer.follow}</h2>
              <ul className="mt-3 flex gap-2">
                {socials.map(({ label, url, Icon }) => (
                  <li key={label}>
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={label}
                      className="inline-flex size-11 items-center justify-center rounded-full border border-white/25 text-white transition-colors hover:border-white hover:bg-white hover:text-ink"
                    >
                      <Icon className="size-5" />
                    </a>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </div>
      </Container>

      <div className="border-t border-white/10">
        <Container className="py-6 text-sm text-white/70">
          <p>
            © {YEAR} {SITE_NAME}. {UI.footer.rights}
          </p>
        </Container>
      </div>
    </footer>
  );
}
