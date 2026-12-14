import { useCallback } from 'react';
import { STRING_DEFAULTS, type StringKey } from '@/content/strings';
import type { NavMenu, SiteContent } from '@/lib/types';
import { useContent } from './useContent';

type Values = Record<string, string | number>;
export type Translate = (key: StringKey, values?: Values) => string;

/** Replaces `{name}`-style placeholders; unknown ones are left as they are. */
export function fillPlaceholders(text: string, values?: Values): string {
  if (!values) return text;
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in values ? String(values[name]) : match,
  );
}

/** Interface copy outside React (e.g. before the app renders): the built-in default. */
export function defaultString(key: StringKey, values?: Values): string {
  return fillPlaceholders(STRING_DEFAULTS[key], values);
}

const selectStrings = (content: SiteContent) => content.strings;

/**
 * The site's interface copy: the text set in the admin when there is one, the built-in default
 * from src/content/strings.ts otherwise. `t('agenda.parallel', { count: 3 })`.
 */
export function useT(): Translate {
  const { data: strings } = useContent(selectStrings);
  return useCallback(
    (key, values) => fillPlaceholders(strings?.[key] || STRING_DEFAULTS[key], values),
    [strings],
  );
}

export type CtaId =
  | 'register'
  | 'partner_with_us'
  | 'register_speakers'
  | 'save_spot'
  | 'become_partner'
  | 'join_hackathon'
  | 'send_inquiry';

/** A call-to-action button's label and target, both editable in the admin. */
export function useCta(id: CtaId) {
  const t = useT();
  return { label: t(`cta.${id}.label`), href: t(`cta.${id}.href`) };
}

const selectSettings = (content: SiteContent) => content.settings;

/** The short site name used in page titles, e.g. "YouthSpeak Forum Europe". */
export function useSiteName(): string {
  const { data: settings } = useContent(selectSettings);
  return settings?.site_name || 'YouthSpeak Forum Europe';
}

/** The links of one menu, in order. */
export function useNavLinks(menu: NavMenu) {
  const { data } = useContent((content) => content.nav);
  return (data ?? []).filter((link) => link.menu === menu);
}
