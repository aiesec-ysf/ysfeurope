import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, ChevronRight, ChevronsUpDown, History, Save } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { cn } from '@/lib/cn';
import { PAGE_TEXT_BLOCKS } from '@/features/pageTexts/keys';
import type { Draft } from '@/features/preview/protocol';
import { imageUrl } from '@/lib/images';
import type { ImageAsset } from '@/lib/types';
import { useMediaQuery } from '@/lib/useMediaQuery';
import { useStaff } from '../auth/context';
import { describeSaveError } from '../lib/errors';
import { setPrefs, usePrefs } from '../lib/prefs';
import { useSaveShortcut, useUnsaved } from '../lib/unsaved';
import { Button, ButtonLink, IconButton } from '../ui/Button';
import { PageHeader } from '../ui/Card';
import { Dialog } from '../ui/Dialog';
import { SaveStatus, type SaveState } from '../ui/SaveStatus';
import { Skeleton } from '../ui/Skeleton';
import { StateMessage } from '../ui/StateMessage';
import { Switch } from '../ui/Switch';
import { toast } from '../ui/toast';
import { ConflictError, contentKey, db, saveRow, useRows } from './api';
import { FieldInput } from './fields';
import { HistoryDialog } from './HistoryDialog';
import { PreviewPane } from './PreviewPane';
import type { CollectionDef, FieldDef, Row } from './types';
import { imagesIn } from './storage';
import { UploadsContext, useUploadCleanup } from './uploads';
import { focusFirstError, sameValues, validate } from './validate';

const PAGES = [
  { id: 'home', label: 'Home', path: '/' },
  { id: 'speakers', label: 'Speakers', path: '/speakers' },
  { id: 'agenda', label: 'Agenda', path: '/agenda' },
  { id: 'partners', label: 'Partners', path: '/partners' },
  { id: 'hackathon', label: 'Hackathon', path: '/hackathon' },
  { id: 'partner_with_us', label: 'Partner with us', path: '/partner-with-us' },
  { id: 'register', label: 'Register', path: '/register' },
  { id: 'privacy', label: 'Privacy policy', path: '/privacy' },
  { id: 'cookies', label: 'Cookie policy', path: '/cookies' },
  { id: 'seo', label: 'Search and link previews', path: null },
] as const;

/** Sections whose items are edited on their own screen. */
const MANAGE: Record<string, { to: string; label: string }> = {
  'home.partners': { to: '/admin/partners', label: 'partners' },
  'home.figures': { to: '/admin/figures', label: 'key figures' },
  'home.speakers': { to: '/admin/speakers', label: 'speakers' },
  'home.gallery': { to: '/admin/gallery', label: 'gallery' },
  'home.faq': { to: '/admin/faqs', label: 'questions' },
  'speakers.hero': { to: '/admin/speakers', label: 'speakers' },
  'agenda.hero': { to: '/admin/agenda', label: 'agenda' },
  'partners.hero': { to: '/admin/partners', label: 'partners' },
  'hackathon.steps': { to: '/admin/hackathon', label: 'steps' },
  'hackathon.prizes': { to: '/admin/hackathon', label: 'prizes' },
  'hackathon.partners': { to: '/admin/partners', label: 'main partners' },
  'hackathon.faq': { to: '/admin/faqs', label: 'questions' },
  'partner_with_us.audience': { to: '/admin/figures', label: 'key figures' },
  'partner_with_us.packages': { to: '/admin/packages', label: 'packages' },
  'partner_with_us.testimonials': { to: '/admin/testimonials', label: 'testimonials' },
  'cookies.page': { to: '/admin/cookies', label: 'cookie list' },
};

const HERO = 'settings:hero';
const HERO_FIELDS: FieldDef[] = [
  { name: 'hero_eyebrow', label: 'Line above the title', type: 'text', max: 120 },
  {
    name: 'hero_text',
    label: 'Introduction',
    type: 'textarea',
    max: 400,
    hint: '**words** become a highlight.',
  },
  {
    name: 'registration_note',
    label: 'Ticker above the button',
    type: 'text',
    max: 160,
    hint: 'Short items separated by “ · ”, e.g. “Free · 18–30 · Brussels”.',
  },
  {
    name: 'hero_image',
    label: 'Hero image',
    type: 'image',
    image: { bucket: 'site', folder: 'hero', preset: 'photo', aspect: 1.6 },
    hint: 'You crop it twice: wide for computers, tall for phones.',
  },
];

function blockFields(key: string): FieldDef[] {
  const block = PAGE_TEXT_BLOCKS[key as keyof typeof PAGE_TEXT_BLOCKS];
  const seo = key.startsWith('seo.');
  const long = key === 'privacy.page' || key === 'cookies.page';
  const all: Record<string, FieldDef> = {
    eyebrow: { name: 'eyebrow', label: 'Small heading', type: 'text', max: 120, half: true },
    title: seo
      ? {
          name: 'title',
          label: 'Title in search results',
          type: 'text',
          max: 70,
          hint: 'Empty: the site name alone. About 60 characters show.',
        }
      : {
          name: 'title',
          label: 'Title',
          type: 'text',
          max: 200,
          half: true,
          hint: '**words** become a highlight.',
        },
    body: seo
      ? {
          name: 'body',
          label: 'Description',
          type: 'textarea',
          max: 300,
          hint: 'About 155 characters show in search results.',
        }
      : { name: 'body', label: long ? 'Text' : 'Text', type: 'rich', max: 30000, blocks: long },
    image: seo
      ? {
          name: 'image',
          label: 'Link preview image',
          type: 'image',
          image: { bucket: 'site', folder: 'pages/og', preset: 'photo', aspect: 1200 / 630 },
        }
      : {
          name: 'image',
          label: 'Image',
          type: 'image',
          image: { bucket: 'site', folder: 'pages', preset: 'photo' },
        },
  };
  return block.fields.map((name) => all[name] as FieldDef);
}

const pseudoDef = (table: 'page_texts' | 'event_settings', fields: FieldDef[]): CollectionDef => ({
  table,
  title: 'Page',
  singular: 'section',
  description: '',
  primary: 'title',
  orderable: table === 'page_texts',
  preview: () => '/',
  fields:
    table === 'page_texts' ? [{ name: 'key', label: 'Key', type: 'text' }, ...fields] : fields,
});

const preview = (text: unknown, length = 70) => {
  const value = String(text ?? '')
    .replace(/[*#[\]]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return value.length > length ? `${value.slice(0, length)}…` : value;
};

/** How a page looks in search results and as a shared link. */
function SearchPreview({
  title,
  body,
  image,
  siteName,
}: {
  title: string;
  body: string;
  image: ImageAsset | null;
  siteName: string;
}) {
  const heading = title ? `${title} · ${siteName}` : siteName;
  return (
    <div className="grid gap-3 sm:col-span-2 sm:grid-cols-2">
      <div className="border-a-border rounded-lg border p-3">
        <p className="text-a-faint mb-1 text-[0.75rem]">In search results</p>
        <p className="truncate text-[1.05rem] text-[#1a0dab] dark:text-[#8ab4f8]">{heading}</p>
        <p className="text-a-muted line-clamp-2 text-[0.8125rem]">
          {body || 'The site’s description is used.'}
        </p>
      </div>
      <div className="border-a-border overflow-hidden rounded-lg border">
        <p className="text-a-faint px-3 pt-2 text-[0.75rem]">As a shared link</p>
        {image ? (
          <img
            src={imageUrl(image.bucket, image.path, Math.min(...image.widths))}
            alt=""
            className="mt-2 aspect-[1.91] w-full object-cover"
          />
        ) : (
          <div className="bg-a-bg text-a-faint mt-2 flex aspect-[1.91] items-center justify-center text-[0.75rem]">
            The site’s default image
          </div>
        )}
        <p className="truncate px-3 pt-2 font-medium">{heading}</p>
        <p className="text-a-muted line-clamp-1 px-3 pb-2 text-[0.8125rem]">{body}</p>
      </div>
    </div>
  );
}

/** Page copy by page and section, beside the live preview of that page. */
export default function PagesEditor() {
  const queryClient = useQueryClient();
  const { isAdmin } = useStaff();
  const [params, setParams] = useSearchParams();
  const page = PAGES.find((item) => item.id === params.get('page')) ?? PAGES[0];
  const texts = useRows('page_texts');
  const settings = useQuery({
    queryKey: ['admin', 'settings', 'full'],
    queryFn: async () => {
      const { data, error } = await db.from('event_settings').select('*').eq('id', 1).single();
      if (error) throw error;
      return data as Row;
    },
  });
  const { preview: previewOn } = usePrefs();
  const wide = useMediaQuery('(min-width: 1280px)');
  const [drafts, setDrafts] = useState<Record<string, Row>>({});
  // The version each section was first edited from: a save after someone else's is noticed.
  const [origins, setOrigins] = useState<Record<string, Row>>({});
  const [errors, setErrors] = useState<Record<string, Record<string, string>>>({});
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const [state, setState] = useState<SaveState>('idle');
  const [conflicts, setConflicts] = useState<string[]>([]);
  const [history, setHistory] = useState<string | null>(null);
  const uploads = useUploadCleanup();
  const [focus, setFocus] = useState<{ id: string } | null>(null);

  const rows = useMemo(
    () => new Map((texts.data ?? []).map((row) => [String(row.key), row])),
    [texts.data],
  );
  const base = (key: string): Row => {
    if (key === HERO) return settings.data ?? { id: '1' };
    return (
      rows.get(key) ?? {
        id: '',
        key,
        eyebrow: '',
        title: '',
        body: '',
        image: null,
        data: {},
        is_published: true,
      }
    );
  };
  const fieldsOf = (key: string) => (key === HERO ? HERO_FIELDS : blockFields(key));
  const value = (key: string) => drafts[key] ?? base(key);
  const dirtyKeys = Object.keys(drafts).filter(
    (key) => !sameValues(fieldsOf(key), drafts[key] as Row, base(key)),
  );
  const dirty = dirtyKeys.length > 0;
  useUnsaved('pages', dirty);

  const keys = [
    ...(page.id === 'home' ? [HERO] : []),
    ...Object.keys(PAGE_TEXT_BLOCKS).filter((key) => key.startsWith(`${page.id}.`)),
  ];

  const change = (key: string, name: string, next: unknown) => {
    setOrigins((previous) => (previous[key] ? previous : { ...previous, [key]: base(key) }));
    setDrafts((previous) => ({
      ...previous,
      [key]: { ...(previous[key] ?? base(key)), [name]: next },
    }));
    setErrors((previous) => {
      if (!previous[key]?.[name]) return previous;
      const { [name]: _gone, ...rest } = previous[key];
      return { ...previous, [key]: rest };
    });
    setState((current) => (current === 'saved' || current === 'error' ? 'idle' : current));
  };

  const save = async (force = false) => {
    if (!dirty || state === 'saving') return;
    const found: Record<string, Record<string, string>> = {};
    for (const key of dirtyKeys) {
      const problems = validate(fieldsOf(key), drafts[key] as Row);
      if (Object.keys(problems).length) found[key] = problems;
    }
    setErrors(found);
    const firstBad = Object.keys(found)[0];
    if (firstBad) {
      setOpen((current) => new Set(current).add(firstBad));
      window.setTimeout(() => focusFirstError(found[firstBad] ?? {}), 50);
      toast.error('Not saved yet', { description: 'Check the highlighted fields.' });
      return;
    }
    setState('saving');
    const clashes: string[] = [];
    const failures: string[] = [];
    const saved: Record<string, Row> = {};
    let order = Math.max(0, ...(texts.data ?? []).map((row) => Number(row.sort_order ?? 0)));
    for (const key of dirtyKeys) {
      const draft = drafts[key] as Row;
      const original = origins[key] ?? base(key);
      try {
        if (key === HERO) {
          saved[key] = await saveRow(pseudoDef('event_settings', HERO_FIELDS), draft, original, {
            force,
          });
        } else {
          saved[key] = await saveRow(
            pseudoDef('page_texts', fieldsOf(key)),
            draft,
            original.id ? original : null,
            { force, sortOrder: ++order },
          );
        }
      } catch (error) {
        if (error instanceof ConflictError) clashes.push(key);
        else failures.push(`${labelOf(key)}: ${describeSaveError(error)}`);
      }
    }
    // Images the saved sections replaced or removed, and uploads none of them kept, are
    // deleted; the images of sections that were not saved stay with their drafts.
    const savedKeys = Object.keys(saved);
    uploads.settle(
      imagesIn(...savedKeys.map((key) => origins[key] ?? base(key))),
      imagesIn(
        ...Object.values(saved),
        ...dirtyKeys.filter((key) => !saved[key]).map((key) => drafts[key]),
      ),
    );
    setDrafts((previous) => {
      const next = { ...previous };
      for (const key of Object.keys(saved)) delete next[key];
      return next;
    });
    setOrigins((previous) => {
      const next = { ...previous };
      for (const key of Object.keys(saved)) delete next[key];
      return next;
    });
    void queryClient.invalidateQueries({ queryKey: contentKey('page_texts') });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'settings'] });
    if (clashes.length) setConflicts(clashes);
    if (failures.length)
      toast.error('Some sections were not saved', { description: failures.join(' · ') });
    setState(
      clashes.length || failures.length ? (Object.keys(saved).length ? 'idle' : 'error') : 'saved',
    );
  };
  useSaveShortcut(() => void save());

  const reveal = (key: string) => {
    setOpen((current) => new Set(current).add(key));
    window.setTimeout(() => {
      const card = document.getElementById(`section-${key}`);
      card?.scrollIntoView({ block: 'start', behavior: 'smooth' });
      card?.querySelector<HTMLElement>('input, textarea, select')?.focus({ preventScroll: true });
    }, 60);
  };

  const drafted: Draft[] = dirtyKeys.map((key) =>
    key === HERO
      ? { table: 'event_settings', row: drafts[key] as Row }
      : { table: 'page_texts', row: drafts[key] as Row },
  );
  const targets = keys.map((key) => {
    const row = value(key);
    return {
      id: key,
      texts:
        key === HERO
          ? [String(row.hero_text ?? '').slice(0, 80), String(row.hero_eyebrow ?? '')]
          : [
              String(row.title ?? ''),
              String(row.eyebrow ?? ''),
              String(row.body ?? '').slice(0, 80),
            ],
    };
  });
  const showPreview = previewOn && wide && page.path !== null;
  const loading = texts.isPending || settings.isPending;
  const siteName = String(settings.data?.site_name ?? 'YouthSpeak Forum Europe');

  function labelOf(key: string) {
    return key === HERO
      ? 'Hero'
      : (PAGE_TEXT_BLOCKS[key as keyof typeof PAGE_TEXT_BLOCKS]?.label ?? key);
  }

  return (
    <UploadsContext.Provider value={uploads.remember}>
      <div className="space-y-5">
        <PageHeader
          title="Pages"
          description="The text of each page, section by section. Click a part of the preview to edit it."
          actions={
            <>
              {wide ? (
                <Button variant="ghost" onClick={() => setPrefs({ preview: !previewOn })}>
                  {previewOn ? 'Hide preview' : 'Show preview'}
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
                    ? `Save ${dirtyKeys.length} sections`
                    : 'Save'}
              </Button>
            </>
          }
        />
        <nav aria-label="Pages" className="flex flex-wrap gap-1.5">
          {PAGES.map((item) => {
            const changed = dirtyKeys.some((key) =>
              key === HERO ? item.id === 'home' : key.startsWith(`${item.id}.`),
            );
            return (
              <button
                key={item.id}
                type="button"
                aria-current={item.id === page.id ? 'page' : undefined}
                onClick={() => setParams({ page: item.id })}
                className={cn(
                  'rounded-full border px-3 py-1 text-[0.8125rem]',
                  item.id === page.id
                    ? 'border-a-accent bg-a-accent-soft text-a-accent-text'
                    : 'border-a-border text-a-muted hover:bg-a-hover',
                )}
              >
                {item.label}
                {changed ? (
                  <span
                    className="bg-a-warning ml-1.5 inline-block size-1.5 rounded-full align-middle"
                    aria-label="(unsaved changes)"
                  />
                ) : null}
              </button>
            );
          })}
        </nav>

        <div
          className={cn(
            showPreview && 'grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]',
          )}
        >
          <div className="min-w-0 space-y-3">
            <div className="flex justify-end">
              <Button
                size="sm"
                variant="ghost"
                icon={<ChevronsUpDown aria-hidden="true" />}
                onClick={() =>
                  setOpen((current) =>
                    keys.every((key) => current.has(key)) ? new Set() : new Set(keys),
                  )
                }
              >
                {keys.every((key) => open.has(key)) ? 'Collapse all' : 'Expand all'}
              </Button>
            </div>
            {loading ? (
              <div className="space-y-2">
                <Skeleton className="h-14" />
                <Skeleton className="h-14" />
                <Skeleton className="h-14" />
              </div>
            ) : texts.isError || settings.isError ? (
              <StateMessage
                tone="error"
                title="The pages could not be loaded"
                onRetry={() => void Promise.all([texts.refetch(), settings.refetch()])}
              />
            ) : (
              keys.map((key) => {
                const row = value(key);
                const isOpen = open.has(key);
                const isDirty = dirtyKeys.includes(key);
                const locked = key === HERO && !isAdmin;
                const manage = MANAGE[key];
                const summary =
                  key === HERO
                    ? preview(row.hero_text)
                    : preview(row.title || row.eyebrow || row.body);
                return (
                  <section
                    key={key}
                    id={`section-${key}`}
                    aria-label={labelOf(key)}
                    onFocusCapture={() => focus?.id !== key && setFocus({ id: key })}
                    className={cn(
                      'border-a-border bg-a-surface scroll-mt-20 rounded-xl border',
                      isDirty && 'border-a-warning/60',
                    )}
                  >
                    <div className="flex items-center gap-1 px-2 py-1.5">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={`panel-${key}`}
                        onClick={() =>
                          setOpen((current) => {
                            const next = new Set(current);
                            if (next.has(key)) next.delete(key);
                            else next.add(key);
                            return next;
                          })
                        }
                        className="hover:bg-a-hover flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-1.5 text-left"
                      >
                        <ChevronRight
                          aria-hidden="true"
                          className={cn(
                            'text-a-faint size-4 shrink-0 transition-transform',
                            isOpen && 'rotate-90',
                          )}
                        />
                        <span className="shrink-0 font-medium">{labelOf(key)}</span>
                        <span className="text-a-muted min-w-0 truncate text-[0.8125rem]">
                          {summary}
                        </span>
                        {isDirty ? (
                          <span className="text-a-warning ml-auto shrink-0 text-[0.75rem]">
                            Unsaved
                          </span>
                        ) : null}
                      </button>
                      {key !== HERO && row.is_published === false ? (
                        <span className="bg-a-hover text-a-muted rounded px-1.5 py-0.5 text-[0.75rem]">
                          Hidden
                        </span>
                      ) : null}
                      {row.id ? (
                        <IconButton
                          label={`Version history of ${labelOf(key)}`}
                          size="sm"
                          onClick={() => setHistory(key)}
                        >
                          <History aria-hidden="true" />
                        </IconButton>
                      ) : null}
                    </div>
                    {isOpen ? (
                      <div
                        id={`panel-${key}`}
                        className="border-a-border grid gap-x-4 gap-y-5 border-t p-4 sm:grid-cols-2"
                      >
                        {locked ? (
                          <p className="text-a-muted sm:col-span-2">
                            Only admins can change the hero.
                          </p>
                        ) : null}
                        {key !== HERO ? (
                          <div className="sm:col-span-2">
                            <Switch
                              checked={row.is_published !== false}
                              onChange={(next) => change(key, 'is_published', next)}
                              label="Show on the site"
                              description="When hidden, the page shows its built-in text."
                            />
                          </div>
                        ) : null}
                        {fieldsOf(key).map((field) => (
                          <FieldInput
                            key={field.name}
                            field={field}
                            value={row[field.name]}
                            disabled={locked}
                            error={errors[key]?.[field.name]}
                            onChange={(next) => change(key, field.name, next)}
                          />
                        ))}
                        {key.startsWith('seo.') ? (
                          <SearchPreview
                            title={String(row.title ?? '')}
                            body={String(row.body ?? '')}
                            image={(row.image as ImageAsset | null) ?? null}
                            siteName={siteName}
                          />
                        ) : null}
                        {manage ? (
                          <div className="sm:col-span-2">
                            <ButtonLink
                              to={manage.to}
                              size="sm"
                              icon={<ArrowRight aria-hidden="true" />}
                            >
                              Edit the {manage.label}
                            </ButtonLink>
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </section>
                );
              })
            )}
          </div>
          {showPreview && page.path ? (
            <PreviewPane
              className="sticky top-20 h-[calc(100svh-6.5rem)]"
              path={page.path}
              drafts={drafted}
              targets={targets}
              focus={focus}
              onPick={reveal}
            />
          ) : null}
        </div>

        <HistoryDialog
          open={history !== null}
          onClose={() => setHistory(null)}
          table={history === HERO ? 'event_settings' : 'page_texts'}
          rowId={history ? String(base(history).id) : null}
          fields={history ? fieldsOf(history) : []}
          onRestore={(values) => {
            if (!history) return;
            const key = history;
            for (const field of fieldsOf(key))
              if (field.name in values) change(key, field.name, values[field.name]);
            if (key !== HERO && 'is_published' in values)
              change(key, 'is_published', values.is_published);
            setOpen((current) => new Set(current).add(key));
            toast.info('Version restored in the editor', {
              description: 'Check the preview, then save to publish it.',
            });
          }}
        />
        <Dialog
          open={conflicts.length > 0}
          onClose={() => setConflicts([])}
          title="Changed by someone else"
          description={`Someone saved ${conflicts.map(labelOf).join(', ')} after you opened this page. Saving yours replaces their changes.`}
          size="sm"
          footer={
            <>
              <Button
                onClick={() => {
                  setDrafts((previous) => {
                    const next = { ...previous };
                    for (const key of conflicts) delete next[key];
                    return next;
                  });
                  setOrigins((previous) => {
                    const next = { ...previous };
                    for (const key of conflicts) delete next[key];
                    return next;
                  });
                  setConflicts([]);
                  void queryClient.invalidateQueries({ queryKey: contentKey('page_texts') });
                  void queryClient.invalidateQueries({ queryKey: ['admin', 'settings'] });
                }}
              >
                Load their versions
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  setConflicts([]);
                  void save(true);
                }}
              >
                Save mine anyway
              </Button>
            </>
          }
        />
      </div>
    </UploadsContext.Provider>
  );
}
