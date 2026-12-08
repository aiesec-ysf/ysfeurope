import { useId, useState } from 'react';
import { Modal } from '@/components/Modal';
import { useT } from '@/features/content/useT';
import { cn } from '@/lib/cn';
import type { CookieCategory, CookieItem } from '@/lib/types';
import {
  closeCookieSettings,
  privacySignal,
  saveConsent,
  type ConsentAction,
  type ConsentChoice,
} from './consent';
import { CookieItemList } from './CookieItemList';
import { consentButton, consentOutline, consentPrimary } from './styles';
import { useConsent, useCookieItems } from './useConsent';

/**
 * The cookie settings: a switch per category (strictly necessary locked on), each with the
 * list of what it stores. Opened from the banner's Customize button and the footer's Cookie
 * settings link. Esc closes it without changing anything.
 */
export default function CookiePreferences({ open }: { open: boolean }) {
  const t = useT();
  return (
    <Modal
      open={open}
      onClose={closeCookieSettings}
      title={t('cookies.settings.title')}
      size="lg"
      className="dark:bg-ink dark:text-white"
    >
      {/* Rendered only while open, so the switches start from the saved choice every time. */}
      <Choices />
    </Modal>
  );
}

function Choices() {
  const t = useT();
  const { record, version } = useConsent();
  const items = useCookieItems();
  // Nothing is switched on until the visitor does it.
  const [analytics, setAnalytics] = useState(!privacySignal && record?.analytics === true);
  const [externalMedia, setExternalMedia] = useState(record?.externalMedia === true);
  const itemsOf = (category: CookieCategory) => items.filter((item) => item.category === category);
  const external = itemsOf('external');

  const save = (choice: ConsentChoice, action: ConsentAction) => {
    const withdrawn =
      record !== null &&
      ((record.analytics && !choice.analytics) || (record.externalMedia && !choice.externalMedia));
    saveConsent(choice, withdrawn ? 'withdraw' : action, version);
    closeCookieSettings();
  };

  return (
    <>
      <p className="mt-2 text-muted dark:text-white/75">{t('cookies.settings.intro')}</p>
      <ul className="mt-4">
        <Category category="necessary" items={itemsOf('necessary')} checked locked />
        <Category
          category="analytics"
          items={itemsOf('analytics')}
          checked={analytics}
          onChange={setAnalytics}
          note={privacySignal ? t('cookies.settings.signal') : undefined}
        />
        {external.length > 0 ? (
          <Category
            category="external"
            items={external}
            checked={externalMedia}
            onChange={setExternalMedia}
          />
        ) : null}
      </ul>
      <div className="mt-4 grid gap-2 border-t border-line pt-5 sm:grid-cols-3 dark:border-white/15">
        <button
          type="button"
          onClick={() => save({ analytics, externalMedia }, 'custom')}
          className={cn(consentButton, consentOutline)}
        >
          {t('cookies.settings.save')}
        </button>
        <button
          type="button"
          onClick={() =>
            save({ analytics: !privacySignal, externalMedia: external.length > 0 }, 'accept_all')
          }
          className={cn(consentButton, consentPrimary)}
        >
          {t('cookies.banner.accept_all')}
        </button>
        <button
          type="button"
          onClick={() => save({ analytics: false, externalMedia: false }, 'reject_all')}
          className={cn(consentButton, consentPrimary)}
        >
          {t('cookies.banner.reject_all')}
        </button>
      </div>
    </>
  );
}

interface CategoryProps {
  category: CookieCategory;
  items: CookieItem[];
  checked: boolean;
  onChange?: (checked: boolean) => void;
  /** Always on (strictly necessary). */
  locked?: boolean;
  /** Why the switch cannot be turned on. */
  note?: string;
}

function Category({ category, items, checked, onChange, locked = false, note }: CategoryProps) {
  const t = useT();
  const id = useId();
  return (
    <li className="border-t border-line py-4 dark:border-white/15">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 id={`${id}-name`} className="font-semibold">
            {t(`cookies.category.${category}.name`)}
          </h3>
          <p
            id={`${id}-description`}
            className="mt-1 text-sm leading-relaxed text-muted dark:text-white/75"
          >
            {t(`cookies.category.${category}.description`)}
          </p>
          {note ? (
            <p className="mt-2 text-sm font-medium text-primary-dark dark:text-primary-light">
              {note}
            </p>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {locked ? (
            <span className="text-xs font-semibold tracking-button text-muted uppercase dark:text-white/70">
              {t('cookies.settings.always_on')}
            </span>
          ) : null}
          <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-labelledby={`${id}-name`}
            aria-describedby={`${id}-description`}
            disabled={locked || note !== undefined}
            onClick={() => onChange?.(!checked)}
            className="relative inline-flex h-11 w-14 shrink-0 items-center justify-center rounded-full disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span
              aria-hidden="true"
              className={cn(
                'h-7 w-12 rounded-full transition-colors duration-200',
                checked ? 'bg-primary' : 'bg-ink/25 dark:bg-white/30',
              )}
            />
            <span
              aria-hidden="true"
              className={cn(
                'absolute top-1/2 left-1/2 -mt-2.5 -ml-2.5 size-5 rounded-full bg-white shadow transition-transform duration-200',
                checked ? 'translate-x-2.5' : '-translate-x-2.5',
              )}
            />
          </button>
        </div>
      </div>
      {items.length > 0 ? (
        <details className="mt-1">
          <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold text-primary-dark dark:text-primary-light">
            {t('cookies.settings.show_items', { count: items.length })}
          </summary>
          <CookieItemList items={items} themed />
        </details>
      ) : null}
    </li>
  );
}
