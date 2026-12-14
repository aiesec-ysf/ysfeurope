import { Fragment } from 'react';
import { useHref } from 'react-router';
import { useT } from '@/features/content/useT';
import { useEventSettings } from '@/features/settings/useEventSettings';

/**
 * A consent sentence with its `{privacy_policy}` placeholder turned into a link. The policy
 * opens in a new tab, so a half-filled form is never lost.
 */
export function ConsentLabel({ text }: { text: string }) {
  const t = useT();
  const { data: settings } = useEventSettings();
  const ownPolicy = useHref('/privacy');
  const href = settings?.privacy_policy_url || ownPolicy;
  const [before = '', ...rest] = text.split('{privacy_policy}');

  return (
    <>
      {before}
      {rest.length > 0
        ? rest.map((after, index) => (
            <Fragment key={index}>
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-primary-dark underline underline-offset-4 hover:text-primary"
              >
                {t('form.privacy_link')}
              </a>
              {after}
            </Fragment>
          ))
        : null}
    </>
  );
}
