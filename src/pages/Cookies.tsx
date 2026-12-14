import { Button } from '@/components/Button';
import { PageHero } from '@/components/PageHero';
import { RichText } from '@/components/RichText';
import { Section } from '@/components/Section';
import { Seo } from '@/components/Seo';
import { openCookieSettings, privacySignal } from '@/features/consent/consent';
import { CookieItemList } from '@/features/consent/CookieItemList';
import { useConsent, useCookieItems } from '@/features/consent/useConsent';
import { useT } from '@/features/content/useT';
import { usePageText } from '@/features/pageTexts/usePageText';
import { useEventSettings } from '@/features/settings/useEventSettings';
import { formatDateRange } from '@/lib/format';
import type { CookieCategory } from '@/lib/types';

const CATEGORIES: readonly CookieCategory[] = ['necessary', 'analytics', 'external'];

/**
 * The cookie policy: the text edited in the admin (page text `cookies.page`), the visitor's
 * current choice with a button to change it, and every item the site stores, by category.
 */
export default function Cookies() {
  const t = useT();
  const policy = usePageText('cookies.page');
  const { data: settings } = useEventSettings();
  const { months, analytics, externalMedia } = useConsent();
  const items = useCookieItems();
  const updated = policy.data?.updated_at
    ? formatDateRange(policy.data.updated_at, null, settings?.timezone ?? 'Europe/Brussels')
    : '';
  const allowed: Record<CookieCategory, boolean> = {
    necessary: true,
    analytics,
    external: externalMedia,
  };

  return (
    <>
      <Seo page="cookies" />
      <PageHero
        text={policy.data ? { ...policy.data, body: '', image: null } : null}
        isLoading={false}
        fallbackTitle="Cookie policy"
      />
      <Section>
        <div className="max-w-3xl">
          {updated ? (
            <p className="text-sm font-medium text-muted">
              {t('cookies.page.updated', { date: updated })}
            </p>
          ) : null}
          {policy.data?.body ? (
            <RichText text={policy.data.body} emphasis="strong" className="mt-6 text-muted" />
          ) : null}

          <div className="mt-10 rounded-card bg-surface-alt p-6 sm:p-8">
            <h2 className="text-h3">{t('cookies.page.choice')}</h2>
            <ul className="mt-4 space-y-2">
              {CATEGORIES.map((category) => (
                <li key={category} className="flex flex-wrap justify-between gap-x-4">
                  <span className="font-medium">{t(`cookies.category.${category}.name`)}</span>
                  <span className="text-muted">
                    {category === 'necessary'
                      ? t('cookies.settings.always_on')
                      : t(allowed[category] ? 'cookies.status.on' : 'cookies.status.off')}
                  </span>
                </li>
              ))}
            </ul>
            {privacySignal ? (
              <p className="mt-4 text-sm text-muted">{t('cookies.settings.signal')}</p>
            ) : null}
            <p className="mt-4 text-sm text-muted">{t('cookies.page.reprompt', { months })}</p>
            <Button className="mt-5" onClick={openCookieSettings}>
              {t('cookies.page.open_settings')}
            </Button>
          </div>

          {CATEGORIES.map((category) => {
            const list = items.filter((item) => item.category === category);
            return (
              <section key={category} aria-labelledby={`cookies-${category}`} className="mt-12">
                <h2 id={`cookies-${category}`} className="text-h3">
                  {t(`cookies.category.${category}.name`)}
                </h2>
                <p className="mt-2 text-muted">{t(`cookies.category.${category}.description`)}</p>
                {list.length > 0 ? (
                  <CookieItemList items={list} className="mt-4 sm:grid-cols-2" />
                ) : (
                  <p className="mt-3 text-sm text-muted">{t('cookies.page.empty')}</p>
                )}
              </section>
            );
          })}
        </div>
      </Section>
    </>
  );
}
