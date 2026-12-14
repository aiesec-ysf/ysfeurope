import { PageHero } from '@/components/PageHero';
import { RichText } from '@/components/RichText';
import { Section } from '@/components/Section';
import { Seo } from '@/components/Seo';
import { useT } from '@/features/content/useT';
import { usePageText } from '@/features/pageTexts/usePageText';
import { useEventSettings } from '@/features/settings/useEventSettings';
import { formatDateRange } from '@/lib/format';

/** The privacy policy, edited in the admin (page text `privacy.page`). */
export default function Privacy() {
  const t = useT();
  const policy = usePageText('privacy.page');
  const { data: settings } = useEventSettings();
  const updated = policy.data?.updated_at
    ? formatDateRange(policy.data.updated_at, null, settings?.timezone ?? 'Europe/Brussels')
    : '';

  return (
    <>
      <Seo page="privacy" />
      <PageHero
        text={policy.data ? { ...policy.data, body: '', image: null } : null}
        isLoading={false}
        fallbackTitle="Privacy policy"
      />
      <Section>
        <div className="max-w-3xl">
          {updated ? (
            <p className="text-sm font-medium text-muted">
              {t('privacy.updated', { date: updated })}
            </p>
          ) : null}
          {policy.data?.body ? (
            <RichText text={policy.data.body} emphasis="strong" className="mt-6 text-muted" />
          ) : null}
        </div>
      </Section>
    </>
  );
}
