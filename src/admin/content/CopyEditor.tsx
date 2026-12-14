import { useQueryClient } from '@tanstack/react-query';
import { RotateCcw, Save, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { cn } from '@/lib/cn';
import { STRING_INFO } from '@/content/stringInfo';
import { STRING_DEFAULTS, type StringKey } from '@/content/strings';
import type { Draft } from '@/features/preview/protocol';
import { useMediaQuery } from '@/lib/useMediaQuery';
import { describeSaveError } from '../lib/errors';
import { setPrefs, usePrefs } from '../lib/prefs';
import { useSaveShortcut, useUnsaved } from '../lib/unsaved';
import { Button, IconButton } from '../ui/Button';
import { PageHeader } from '../ui/Card';
import { confirmAction } from '../ui/confirm';
import { inputClass } from '../ui/Field';
import { SaveStatus, type SaveState } from '../ui/SaveStatus';
import { Skeleton } from '../ui/Skeleton';
import { StateMessage } from '../ui/StateMessage';
import { toast } from '../ui/toast';
import { contentKey, db, useRows } from './api';
import { PreviewPane } from './PreviewPane';
import { isLink } from './validate';

const KEYS = Object.keys(STRING_INFO) as StringKey[];
const GROUPS = [...new Set(KEYS.map((key) => STRING_INFO[key].group))];

/** The page where a group of texts can be seen. */
const GROUP_PAGES: Record<string, string> = {
  'Registration form': '/register',
  Forms: '/register',
  Messages: '/register',
  'Partnership form': '/partner-with-us',
  Partners: '/partners',
  Agenda: '/agenda',
  Speakers: '/speakers',
  Hackathon: '/hackathon',
  'Cookie policy': '/cookies',
  'Cookie categories': '/cookies',
  'Cookie banner': '/cookies',
  'Privacy policy': '/privacy',
  'Page not found': '/this-page-does-not-exist',
};

function problem(key: StringKey, value: string): string | null {
  const info = STRING_INFO[key];
  if (value.length > 2000) return 'At most 2000 characters.';
  const missing = (info.placeholders ?? []).filter((name) => !value.includes(`{${name}}`));
  if (value && missing.length)
    return `Keep ${missing.map((name) => `{${name}}`).join(' and ')}: it is replaced on the site.`;
  if (info.kind === 'link' && value && !isLink(value.trim()))
    return 'Enter a page of the site (/register) or a full address (https://…).';
  return null;
}

/** Every short text of the interface (buttons, form labels, messages), grouped, with the defaults. */
export default function CopyEditor() {
  const queryClient = useQueryClient();
  const strings = useRows('site_strings');
  const { preview } = usePrefs();
  const wide = useMediaQuery('(min-width: 1280px)');
  const [group, setGroup] = useState(GROUPS[0] ?? '');
  const [search, setSearch] = useState('');
  const [drafts, setDrafts] = useState<Partial<Record<StringKey, string>>>({});
  const [state, setState] = useState<SaveState>('idle');
  const [origins, setOrigins] = useState<Partial<Record<StringKey, string>>>({});

  const saved = useMemo(
    () =>
      new Map(
        (strings.data ?? [])
          .filter((row) => row.locale === 'en')
          .map((row) => [String(row.key), row]),
      ),
    [strings.data],
  );
  const current = (key: StringKey) =>
    drafts[key] ?? String(saved.get(key)?.value ?? STRING_DEFAULTS[key]);
  const dirtyKeys = (Object.keys(drafts) as StringKey[]).filter(
    (key) => drafts[key] !== String(saved.get(key)?.value ?? STRING_DEFAULTS[key]),
  );
  const dirty = dirtyKeys.length > 0;
  useUnsaved('copy', dirty);

  const needle = search.trim().toLowerCase();
  const visible = KEYS.filter((key) =>
    needle
      ? `${key} ${STRING_INFO[key].label} ${current(key)}`.toLowerCase().includes(needle)
      : STRING_INFO[key].group === group,
  );

  const save = async () => {
    if (!dirty || state === 'saving') return;
    const bad = dirtyKeys.find((key) => problem(key, drafts[key] ?? ''));
    if (bad) {
      setSearch('');
      setGroup(STRING_INFO[bad].group);
      toast.error('Not saved yet', {
        description: `${STRING_INFO[bad].label}: ${problem(bad, drafts[bad] ?? '')}`,
      });
      return;
    }
    // Someone else may have changed the same texts since this screen was opened.
    const { data: latest } = await db
      .from('site_strings')
      .select('key, updated_at')
      .eq('locale', 'en')
      .in('key', dirtyKeys);
    const clashes = (latest ?? []).filter(
      (row: { key: string; updated_at: string }) =>
        row.updated_at !== (origins[row.key as StringKey] ?? row.updated_at),
    );
    if (clashes.length) {
      const ok = await confirmAction({
        title: 'Changed by someone else',
        description: `${clashes.length === 1 ? 'One of these texts was' : `${clashes.length} of these texts were`} changed by someone else after you opened this screen. Save yours anyway?`,
        confirmLabel: 'Save mine',
        tone: 'primary',
      });
      if (!ok) return;
    }
    setState('saving');
    const { error } = await db.from('site_strings').upsert(
      dirtyKeys.map((key) => ({ locale: 'en', key, value: drafts[key] ?? '' })),
      { onConflict: 'locale,key' },
    );
    if (error) {
      setState('error');
      toast.error('Not saved', { description: describeSaveError(error) });
      return;
    }
    setDrafts({});
    setOrigins({});
    setState('saved');
    await queryClient.invalidateQueries({ queryKey: contentKey('site_strings') });
  };
  useSaveShortcut(() => void save());

  const drafted: Draft[] = dirtyKeys.map((key) => ({
    table: 'site_strings',
    row: { key, value: drafts[key] },
  }));
  const targets = visible.map((key) => ({
    id: key,
    texts: [
      current(key)
        .replace(/\{[a-z_]+\}/g, '')
        .slice(0, 60),
    ],
  }));
  const path =
    GROUP_PAGES[
      needle ? (STRING_INFO[visible[0] ?? KEYS[0] ?? 'cta.register.label']?.group ?? '') : group
    ] ?? '/';
  const showPreview = preview && wide;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Interface text"
        description="Buttons, form labels, messages and other short texts. An empty change keeps the built-in text."
        actions={
          <>
            {wide ? (
              <Button variant="ghost" onClick={() => setPrefs({ preview: !preview })}>
                {preview ? 'Hide preview' : 'Show preview'}
              </Button>
            ) : null}
            <SaveStatus state={dirty ? 'dirty' : state} />
            <Button
              variant="primary"
              icon={<Save aria-hidden="true" />}
              disabled={!dirty || state === 'saving'}
              onClick={() => void save()}
            >
              {state === 'saving'
                ? 'Saving…'
                : dirtyKeys.length > 1
                  ? `Save ${dirtyKeys.length} texts`
                  : 'Save'}
            </Button>
          </>
        }
      />
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative w-full sm:w-64">
          <span className="sr-only">Search all texts</span>
          <Search
            aria-hidden="true"
            className="text-a-faint absolute top-1/2 left-3 size-4 -translate-y-1/2"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search all texts…"
            className={cn(inputClass, 'h-9 pl-9')}
          />
        </label>
        <div role="group" aria-label="Groups" className="flex flex-wrap gap-1">
          {GROUPS.map((name) => {
            const changed = dirtyKeys.some((key) => STRING_INFO[key].group === name);
            return (
              <button
                key={name}
                type="button"
                aria-pressed={!needle && group === name}
                onClick={() => {
                  setSearch('');
                  setGroup(name);
                }}
                className={cn(
                  'rounded-full border px-3 py-1 text-[0.8125rem]',
                  !needle && group === name
                    ? 'border-a-accent bg-a-accent-soft text-a-accent-text'
                    : 'border-a-border text-a-muted hover:bg-a-hover',
                )}
              >
                {name}
                {changed ? (
                  <span
                    className="bg-a-warning ml-1.5 inline-block size-1.5 rounded-full align-middle"
                    aria-label="(unsaved changes)"
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      <div
        className={cn(
          showPreview && 'grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]',
        )}
      >
        <div className="min-w-0">
          {strings.isPending ? (
            <Skeleton className="h-96" />
          ) : strings.isError ? (
            <StateMessage
              tone="error"
              title="The texts could not be loaded"
              onRetry={() => void strings.refetch()}
            />
          ) : !visible.length ? (
            <StateMessage title="No text matches" description="Try another word." />
          ) : (
            <ul className="border-a-border bg-a-surface divide-a-border divide-y rounded-xl border">
              {visible.map((key) => {
                const info = STRING_INFO[key];
                const value = current(key);
                const fallback = STRING_DEFAULTS[key];
                const error = problem(key, value);
                const custom = value !== fallback;
                const long = fallback.length > 70 || value.includes('\n');
                const Input = long ? 'textarea' : 'input';
                return (
                  <li key={key} id={`text-${key}`} className="scroll-mt-24 px-4 py-3">
                    <div className="mb-1.5 flex items-start justify-between gap-3">
                      <label htmlFor={`input-${key}`} className="min-w-0">
                        <span className="font-medium">{info.label}</span>
                        <span className="text-a-faint block font-mono text-[0.6875rem]">{key}</span>
                      </label>
                      <div className="flex shrink-0 items-center gap-1">
                        {dirtyKeys.includes(key) ? (
                          <span className="text-a-warning text-[0.75rem]">Unsaved</span>
                        ) : custom ? (
                          <span className="text-a-muted text-[0.75rem]">Changed</span>
                        ) : null}
                        {custom ? (
                          <IconButton
                            label={`Use the built-in text for ${info.label}`}
                            size="sm"
                            onClick={() =>
                              setDrafts((previous) => ({ ...previous, [key]: fallback }))
                            }
                          >
                            <RotateCcw aria-hidden="true" />
                          </IconButton>
                        ) : null}
                      </div>
                    </div>
                    <Input
                      id={`input-${key}`}
                      value={value}
                      placeholder={fallback}
                      aria-invalid={error ? true : undefined}
                      aria-describedby={error ? `error-${key}` : undefined}
                      onChange={(
                        event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
                      ) => {
                        setOrigins((previous) =>
                          key in previous
                            ? previous
                            : { ...previous, [key]: String(saved.get(key)?.updated_at ?? '') },
                        );
                        setDrafts((previous) => ({ ...previous, [key]: event.target.value }));
                        setState((s) => (s === 'saved' || s === 'error' ? 'idle' : s));
                      }}
                      className={cn(
                        inputClass,
                        long && '[field-sizing:content] h-auto min-h-20 py-2',
                      )}
                    />
                    {error ? (
                      <p
                        id={`error-${key}`}
                        className="text-a-danger mt-1 text-[0.8125rem] font-medium"
                      >
                        {error}
                      </p>
                    ) : info.placeholders?.length ? (
                      <p className="text-a-faint mt-1 text-[0.75rem]">
                        Keeps {info.placeholders.map((name) => `{${name}}`).join(', ')}
                      </p>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        {showPreview ? (
          <PreviewPane
            className="sticky top-20 h-[calc(100svh-6.5rem)]"
            path={path}
            drafts={drafted}
            targets={targets}
            onPick={(key) => {
              const element = document.getElementById(`text-${key}`);
              element?.scrollIntoView({ block: 'center', behavior: 'smooth' });
              element
                ?.querySelector<HTMLElement>('input, textarea')
                ?.focus({ preventScroll: true });
            }}
          />
        ) : null}
      </div>
    </div>
  );
}
