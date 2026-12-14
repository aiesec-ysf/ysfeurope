import { Mail } from 'lucide-react';
import { Fragment } from 'react';
import { Link } from 'react-router';
import { Container } from '@/components/Container';
import { FacebookIcon, InstagramIcon, LinkedinIcon } from '@/components/icons';
import { Logo } from '@/components/Logo';
import { Highlighted } from '@/components/RichText';
import { openCookieSettings } from '@/features/consent/consent';
import { useNavLinks, useSiteName, useT } from '@/features/content/useT';
import { useEventSettings } from '@/features/settings/useEventSettings';
import { isInternalLink } from '@/lib/links';
import type { NavLinkItem, Organiser } from '@/lib/types';

const YEAR = new Date().getFullYear();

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

const linkClass =
  'inline-flex min-h-11 items-center text-white/80 transition-colors hover:text-white sm:min-h-9';

function FooterMenu({ title, links }: { title: string; links: NavLinkItem[] }) {
  if (links.length === 0) return null;
  return (
    <nav aria-label={title}>
      <h2 className="text-eyebrow text-primary-light uppercase">{title}</h2>
      <ul className="mt-4 space-y-1">
        {links.map((link) => (
          <li key={link.id}>
            {isInternalLink(link.href) ? (
              <Link to={link.href} className={linkClass}>
                {link.label}
              </Link>
            ) : (
              <a href={link.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
                {link.label}
              </a>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function Footer() {
  const t = useT();
  const siteName = useSiteName();
  const explore = useNavLinks('main');
  const takePart = useNavLinks('footer');
  const { data: settings } = useEventSettings();
  const organisers = settings?.organisers ?? [];
  // The site's own policy page, unless the admin points to one elsewhere.
  const privacyHref = settings?.privacy_policy_url || '/privacy';

  const socials = [
    { label: 'Instagram', url: settings?.instagram_url, Icon: InstagramIcon },
    { label: 'LinkedIn', url: settings?.linkedin_url, Icon: LinkedinIcon },
    { label: 'Facebook', url: settings?.facebook_url, Icon: FacebookIcon },
  ].filter((social): social is typeof social & { url: string } => Boolean(social.url));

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
              {organisers.length > 1 ? t('footer.co_organised_by') : t('footer.organised_by')}{' '}
              <OrganiserList organisers={organisers} />.
            </p>
          ) : null}
        </div>

        <FooterMenu title={t('footer.explore')} links={explore} />
        <FooterMenu title={t('footer.take_part')} links={takePart} />

        <div>
          {settings?.contact_email ? (
            <>
              <h2 className="text-eyebrow text-primary-light uppercase">{t('footer.contact')}</h2>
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
              <h2 className="mt-8 text-eyebrow text-primary-light uppercase">
                {t('footer.follow')}
              </h2>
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
        <Container className="flex flex-col gap-2 py-6 text-sm text-white/70 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {YEAR} {siteName}. {t('footer.rights')}
          </p>
          <ul className="flex flex-wrap gap-x-6">
            <li>
              {isInternalLink(privacyHref) ? (
                <Link to={privacyHref} className={linkClass}>
                  {t('footer.privacy')}
                </Link>
              ) : (
                <a
                  href={privacyHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  {t('footer.privacy')}
                </a>
              )}
            </li>
            <li>
              <Link to="/cookies" className={linkClass}>
                {t('footer.cookie_policy')}
              </Link>
            </li>
            <li>
              {/* Withdrawing consent is one click away on every page. */}
              <button type="button" onClick={openCookieSettings} className={linkClass}>
                {t('footer.cookie_settings')}
              </button>
            </li>
          </ul>
        </Container>
      </div>
    </footer>
  );
}
