import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  ClipboardCopy,
  Columns3,
  Download,
  Mail,
  Search,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { cn } from '@/lib/cn';
import { supabase } from '@/lib/supabase';
import { useStaff } from '../auth/context';
import { freshRegistrations } from '../data/realtime';
import { useAdminSettings } from '../data/settings';
import { describeError } from '../lib/errors';
import { exportSheet } from '../lib/export';
import { countryName, formatDateTime, formatNumber, humanize, timeAgo } from '../lib/format';
import { setPrefs, usePrefs } from '../lib/prefs';
import { useStore } from '../lib/store';
import { mayLeave, useUnsaved } from '../lib/unsaved';
import { Button, IconButton } from '../ui/Button';
import { PageHeader } from '../ui/Card';
import { confirmAction } from '../ui/confirm';
import { Dialog } from '../ui/Dialog';
import { inputClass } from '../ui/Field';
import { Menu } from '../ui/Menu';
import { Sheet } from '../ui/Sheet';
import { Skeleton } from '../ui/Skeleton';
import { StateMessage } from '../ui/StateMessage';
import { toast } from '../ui/toast';
import {
  ageOn,
  COLUMNS_LIST,
  deleteMany,
  registrationSheet,
  registrationsKey,
  sourceOf,
  STATUS_LABELS,
  STATUS_STYLES,
  STATUSES,
  updateMany,
  useRegistrations,
  type Registration,
  type Status,
} from './registrations';

const ROW = 44;
const CHECK = 44;
const selectClass = cn(inputClass, 'h-9 w-auto min-w-0 pr-8 text-sm');
const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true });

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        'inline-flex rounded-full px-2 py-0.5 text-[0.75rem] font-medium whitespace-nowrap',
        STATUS_STYLES[status as Status] ?? 'bg-a-hover',
      )}
    >
      {STATUS_LABELS[status as Status] ?? status}
    </span>
  );
}

interface Filters {
  q: string;
  status: string;
  country: string;
  occupation: string;
  participation: string;
  from: string;
  to: string;
  duplicates: boolean;
}
const NO_FILTERS: Filters = {
  q: '',
  status: '',
  country: '',
  occupation: '',
  participation: '',
  from: '',
  to: '',
  duplicates: false,
};

interface DetailsProps {
  row: Registration;
  all: Registration[];
  duplicates: number;
  position: string;
  onMove: (step: number) => void;
  onOpen: (id: string) => void;
  onClose: () => void;
  onStatus: (ids: string[], status: Status) => void;
  onDelete: (rows: Registration[]) => void;
}

/** One registration: every answer, its status, notes, and the people in the same team. */
function Details({
  row,
  all,
  duplicates,
  position,
  onMove,
  onOpen,
  onClose,
  onStatus,
  onDelete,
}: DetailsProps) {
  const queryClient = useQueryClient();
  const { isAdmin } = useStaff();
  const [notes, setNotes] = useState(row.admin_notes);
  const [savingNotes, setSavingNotes] = useState(false);
  const notesDirty = notes !== row.admin_notes;
  useUnsaved(`registration-notes:${row.id}`, notesDirty);
  const team = row.team_name
    ? all.filter(
        (item) =>
          item.id !== row.id &&
          item.team_name.trim().toLowerCase() === row.team_name.trim().toLowerCase(),
      )
    : [];
  const sameEmail =
    duplicates > 1 ? all.filter((item) => item.id !== row.id && item.email === row.email) : [];

  const saveNotes = async () => {
    setSavingNotes(true);
    const { error } = await supabase
      .from('registrations')
      .update({ admin_notes: notes })
      .eq('id', row.id);
    setSavingNotes(false);
    if (error) {
      toast.error('Notes not saved', { description: describeError(error) });
      return;
    }
    queryClient.setQueryData<Registration[]>(registrationsKey, (old) =>
      old?.map((item) => (item.id === row.id ? { ...item, admin_notes: notes } : item)),
    );
    toast.success('Notes saved');
  };

  const facts: [string, React.ReactNode][] = [
    [
      'Email',
      <a
        key="email"
        href={`mailto:${row.email}`}
        className="text-a-accent-text underline-offset-2 hover:underline"
      >
        {row.email}
      </a>,
    ],
    ['Country', countryName(row.country)],
    ['City', row.city],
    ['Organisation', row.organisation],
    ['Occupation', humanize(row.occupation)],
    ['Age', `${ageOn(row.date_of_birth)} (born ${row.date_of_birth})`],
    ['Joins', `${humanize(row.participation)}${row.team_name ? ` · team “${row.team_name}”` : ''}`],
    ['Dietary needs', row.dietary_needs || '—'],
    ['Accessibility', row.accessibility_needs || '—'],
    ['Heard from', row.heard_from ? humanize(row.heard_from) : '—'],
    ['Came from', [sourceOf(row), row.utm_medium, row.utm_campaign].filter(Boolean).join(' · ')],
    ['Registered', `${formatDateTime(row.created_at)} (${timeAgo(row.created_at)})`],
    ['Status changed', row.status_changed_at ? formatDateTime(row.status_changed_at) : '—'],
    ['Checked in', row.checked_in_at ? formatDateTime(row.checked_in_at) : '—'],
    [
      'Consent',
      row.consent_timestamp
        ? `${formatDateTime(row.consent_timestamp)} · privacy policy v${row.consent_policy_version ?? '?'}`
        : 'Given',
    ],
  ];

  return (
    <Sheet
      open
      onClose={onClose}
      title={row.full_name}
      meta={
        <>
          {position} · registered {timeAgo(row.created_at)}
        </>
      }
      actions={
        <>
          <IconButton label="Previous registration" size="sm" onClick={() => onMove(-1)}>
            <ChevronLeft aria-hidden="true" />
          </IconButton>
          <IconButton label="Next registration" size="sm" onClick={() => onMove(1)}>
            <ChevronRight aria-hidden="true" />
          </IconButton>
        </>
      }
    >
      <div className="space-y-6">
        <section aria-label="Status" className="space-y-2">
          <div role="group" aria-label="Set the status" className="flex flex-wrap gap-1.5">
            {STATUSES.map((status) => (
              <button
                key={status}
                type="button"
                aria-pressed={row.status === status}
                onClick={() => row.status !== status && onStatus([row.id], status)}
                className={cn(
                  'rounded-full border px-3 py-1 text-[0.8125rem]',
                  row.status === status
                    ? cn('border-transparent font-medium', STATUS_STYLES[status])
                    : 'border-a-border text-a-muted hover:bg-a-hover',
                )}
              >
                {STATUS_LABELS[status]}
              </button>
            ))}
          </div>
          {row.status === 'accepted' ? (
            <Button
              variant="primary"
              icon={<UserCheck aria-hidden="true" />}
              onClick={() => onStatus([row.id], 'checked_in')}
            >
              Check in now
            </Button>
          ) : null}
        </section>

        {duplicates > 1 ? (
          <p
            role="note"
            className="bg-a-warning-soft text-a-warning rounded-lg px-3 py-2 text-[0.8125rem]"
          >
            This email registered {duplicates} times.{' '}
            {sameEmail.map((item) => (
              <button
                key={item.id}
                type="button"
                className="font-medium underline"
                onClick={() => onOpen(item.id)}
              >
                {formatDateTime(item.created_at)}
              </button>
            ))}
          </p>
        ) : null}

        <dl className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-x-3 gap-y-2">
          {facts.map(([term, value]) => (
            <div key={term} className="contents">
              <dt className="text-a-muted">{term}</dt>
              <dd className="break-words">{value}</dd>
            </div>
          ))}
        </dl>

        {team.length ? (
          <section aria-label="Same team" className="space-y-1.5">
            <h3 className="font-medium">
              Also in “{row.team_name}” ({team.length})
            </h3>
            <ul className="space-y-1">
              {team.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpen(item.id)}
                    className="truncate text-left hover:underline"
                  >
                    {item.full_name}
                  </button>
                  <StatusBadge status={item.status} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section aria-label="Notes" className="space-y-2">
          <label htmlFor="registration-notes" className="font-medium">
            Notes for the team
          </label>
          <textarea
            id="registration-notes"
            value={notes}
            maxLength={5000}
            rows={4}
            onChange={(event) => setNotes(event.target.value)}
            className={cn(inputClass, 'h-auto py-2')}
            placeholder="Only the organising team sees these."
          />
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="primary"
              disabled={!notesDirty || savingNotes}
              onClick={() => void saveNotes()}
            >
              {savingNotes ? 'Saving…' : 'Save notes'}
            </Button>
            {notesDirty ? <span className="text-a-warning text-[0.8125rem]">Unsaved</span> : null}
          </div>
        </section>

        <section
          aria-label="Actions"
          className="border-a-border flex flex-wrap gap-2 border-t pt-4"
        >
          <Button
            size="sm"
            icon={<ClipboardCopy aria-hidden="true" />}
            onClick={() =>
              void navigator.clipboard
                .writeText(row.email)
                .then(() => toast.success('Email copied'))
            }
          >
            Copy email
          </Button>
          <a
            href={`mailto:${row.email}`}
            className="border-a-border hover:bg-a-hover inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-[0.8125rem] [&_svg]:size-4"
          >
            <Mail aria-hidden="true" /> Write an email
          </a>
          {isAdmin ? (
            <Button
              size="sm"
              variant="ghost"
              className="text-a-danger ml-auto"
              icon={<Trash2 aria-hidden="true" />}
              onClick={() => onDelete([row])}
            >
              Delete
            </Button>
          ) : null}
        </section>
      </div>
    </Sheet>
  );
}

/** Everyone who registered: filter, sort, open, change status in bulk, export. Handles thousands of rows. */
export default function RegistrationsPage() {
  const queryClient = useQueryClient();
  const { isAdmin } = useStaff();
  const query = useRegistrations();
  const settings = useAdminSettings();
  const { registrationColumns } = usePrefs();
  const fresh = useStore(freshRegistrations);
  const [params, setParams] = useSearchParams();
  const openId = params.get('open');
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [sort, setSort] = useState<{ id: string; desc: boolean }>({ id: 'created_at', desc: true });
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [chooser, setChooser] = useState(false);
  const lastClicked = useRef<number | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ top: 0, height: 600 });

  const all = useMemo(() => query.data ?? [], [query.data]);
  const columns = COLUMNS_LIST.filter((column) =>
    (registrationColumns ?? COLUMNS_LIST.filter((c) => c.initial).map((c) => c.id)).includes(
      column.id,
    ),
  );
  const emailCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of all) counts.set(row.email, (counts.get(row.email) ?? 0) + 1);
    return counts;
  }, [all]);

  // Typing stays smooth with thousands of rows: the table follows a moment later.
  const deferred = useDeferredValue(filters);
  const rows = useMemo(() => {
    const filters = deferred;
    const needle = filters.q.trim().toLowerCase();
    const column = COLUMNS_LIST.find((item) => item.id === sort.id) ?? COLUMNS_LIST[0];
    const key = (row: Registration) => (column?.sort ?? column?.text ?? (() => ''))(row);
    const list = all.filter(
      (row) =>
        (!needle ||
          `${row.full_name} ${row.email} ${row.organisation} ${row.city} ${row.team_name}`
            .toLowerCase()
            .includes(needle)) &&
        (!filters.status || row.status === filters.status) &&
        (!filters.country || row.country === filters.country) &&
        (!filters.occupation || row.occupation === filters.occupation) &&
        (!filters.participation || row.participation === filters.participation) &&
        (!filters.from || row.created_at.slice(0, 10) >= filters.from) &&
        (!filters.to || row.created_at.slice(0, 10) <= filters.to) &&
        (!filters.duplicates || (emailCounts.get(row.email) ?? 0) > 1),
    );
    const keyed = list.map((row) => ({ row, key: key(row) }));
    keyed.sort((a, b) => {
      const order =
        typeof a.key === 'number' && typeof b.key === 'number'
          ? a.key - b.key
          : collator.compare(String(a.key), String(b.key));
      return sort.desc ? -order : order;
    });
    return keyed.map((item) => item.row);
  }, [all, deferred, sort, emailCounts]);

  const countries = useMemo(
    () =>
      [...new Set(all.map((row) => row.country))].sort((a, b) =>
        countryName(a).localeCompare(countryName(b)),
      ),
    [all],
  );
  const statusCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of all) counts.set(row.status, (counts.get(row.status) ?? 0) + 1);
    return counts;
  }, [all]);
  const placesTaken =
    (statusCounts.get('pending') ?? 0) +
    (statusCounts.get('accepted') ?? 0) +
    (statusCounts.get('checked_in') ?? 0);
  const capacity = settings.data?.capacity ?? null;
  const filtered = JSON.stringify(filters) !== JSON.stringify(NO_FILTERS);

  // New registrations stay highlighted for a little while.
  useEffect(() => {
    if (!fresh.size) return;
    const timer = window.setTimeout(() => freshRegistrations.set(new Set()), 20_000);
    return () => window.clearTimeout(timer);
  }, [fresh]);

  useEffect(() => {
    const element = scroller.current;
    if (!element) return;
    const observer = new ResizeObserver(
      ([entry]) =>
        entry && setView((current) => ({ ...current, height: entry.contentRect.height })),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [query.isSuccess]);

  const patch = (ids: Set<string>, values: Partial<Registration>) =>
    queryClient.setQueryData<Registration[]>(registrationsKey, (old) =>
      old?.map((row) => (ids.has(row.id) ? { ...row, ...values } : row)),
    );

  const setStatus = async (ids: string[], status: Status) => {
    const idSet = new Set(ids);
    const before = new Map(
      all.filter((row) => idSet.has(row.id)).map((row) => [row.id, row.status]),
    );
    patch(idSet, { status, status_changed_at: new Date().toISOString() });
    try {
      await updateMany(ids, { status });
      toast.success(
        ids.length === 1
          ? `Status: ${STATUS_LABELS[status]}`
          : `${formatNumber(ids.length)} registrations: ${STATUS_LABELS[status]}`,
        {
          action: {
            label: 'Undo',
            onClick: () => {
              const groups = new Map<string, string[]>();
              for (const [id, previous] of before)
                groups.set(previous, [...(groups.get(previous) ?? []), id]);
              void Promise.all(
                [...groups].map(([previous, group]) => updateMany(group, { status: previous })),
              )
                .then(() => {
                  for (const [previous, group] of groups)
                    patch(new Set(group), { status: previous });
                  toast.success('Status changed back');
                })
                .catch((error: unknown) =>
                  toast.error('Could not undo', { description: describeError(error) }),
                );
            },
          },
        },
      );
    } catch (error) {
      void queryClient.invalidateQueries({ queryKey: registrationsKey });
      toast.error('Status not changed', { description: describeError(error) });
    }
  };

  const remove = async (targets: Registration[]) => {
    const many = targets.length > 1;
    const ok = await confirmAction({
      title: many
        ? `Delete ${formatNumber(targets.length)} registrations?`
        : `Delete the registration of ${targets[0]?.full_name}?`,
      description:
        'This cannot be undone. To answer a request to erase someone’s data, use Settings → Personal data instead: it covers everything stored about them.',
      confirmLabel: 'Delete',
      typeToConfirm: many ? 'delete' : undefined,
    });
    if (!ok) return;
    try {
      const ids = targets.map((row) => row.id);
      await deleteMany(ids);
      const idSet = new Set(ids);
      queryClient.setQueryData<Registration[]>(registrationsKey, (old) =>
        old?.filter((row) => !idSet.has(row.id)),
      );
      setSelected(new Set());
      if (openId && idSet.has(openId)) setParams({}, { replace: true });
      toast.success(
        many ? `${formatNumber(ids.length)} registrations deleted` : 'Registration deleted',
      );
    } catch (error) {
      toast.error('Not deleted', { description: describeError(error) });
    }
  };

  const toggle = (index: number, shift: boolean) => {
    const row = rows[index];
    if (!row) return;
    setSelected((current) => {
      const next = new Set(current);
      const on = !current.has(row.id);
      const from =
        shift && lastClicked.current !== null ? Math.min(lastClicked.current, index) : index;
      const to =
        shift && lastClicked.current !== null ? Math.max(lastClicked.current, index) : index;
      for (let i = from; i <= to; i++) {
        const id = rows[i]?.id;
        if (id) {
          if (on) next.add(id);
          else next.delete(id);
        }
      }
      return next;
    });
    lastClicked.current = index;
  };

  const chosen = rows.filter((row) => selected.has(row.id));
  const scope = chosen.length ? chosen : rows;
  const scopeLabel = chosen.length
    ? `${formatNumber(chosen.length)} selected`
    : filtered
      ? `${formatNumber(rows.length)} shown`
      : `all ${formatNumber(rows.length)}`;
  const copyEmails = () => {
    const emails = [...new Set(scope.map((row) => row.email))];
    void navigator.clipboard
      .writeText(emails.join(', '))
      .then(() =>
        toast.success(`${formatNumber(emails.length)} email addresses copied`, {
          description: 'Paste them into the Bcc field.',
        }),
      )
      .catch(() => toast.error('Copying is blocked in this browser'));
  };
  const download = (format: 'csv' | 'xlsx') =>
    void exportSheet(
      registrationSheet(scope),
      format,
      chosen.length ? 'registrations-selected' : 'registrations',
    );

  const openIndex = openId ? rows.findIndex((row) => row.id === openId) : -1;
  const openRow = openId ? (rows[openIndex] ?? all.find((row) => row.id === openId)) : undefined;
  const template = `${CHECK}px ${columns.map((column) => `${column.width}px`).join(' ')}`;
  const width = CHECK + columns.reduce((sum, column) => sum + column.width, 0);
  const first = Math.max(0, Math.floor(view.top / ROW) - 10);
  const last = Math.min(rows.length, Math.ceil((view.top + view.height) / ROW) + 10);
  const allChosen = rows.length > 0 && chosen.length === rows.length;
  const set = (patchValues: Partial<Filters>) =>
    setFilters((current) => ({ ...current, ...patchValues }));

  return (
    <div className="space-y-4">
      <PageHeader
        title="Registrations"
        description={
          query.isSuccess
            ? `${formatNumber(all.length)} registrations · ${formatNumber(placesTaken)} places taken${capacity ? ` of ${formatNumber(capacity)}` : ''}`
            : 'Everyone who registered for the forum.'
        }
        actions={
          <>
            <Button icon={<Columns3 aria-hidden="true" />} onClick={() => setChooser(true)}>
              Columns
            </Button>
            <Menu
              trigger={(props) => (
                <Button icon={<Download aria-hidden="true" />} disabled={!rows.length} {...props}>
                  Export
                </Button>
              )}
              items={[
                { label: `CSV (${scopeLabel})`, onSelect: () => download('csv') },
                { label: `Excel (${scopeLabel})`, onSelect: () => download('xlsx') },
              ]}
            />
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <label className="relative w-full sm:w-64">
          <span className="sr-only">Search registrations</span>
          <Search
            aria-hidden="true"
            className="text-a-faint absolute top-1/2 left-3 size-4 -translate-y-1/2"
          />
          <input
            type="search"
            value={filters.q}
            onChange={(event) => set({ q: event.target.value })}
            placeholder="Name, email, organisation, team…"
            className={cn(inputClass, 'h-9 pl-9')}
          />
        </label>
        <select
          aria-label="Status"
          value={filters.status}
          onChange={(event) => set({ status: event.target.value })}
          className={selectClass}
        >
          <option value="">Every status</option>
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {STATUS_LABELS[status]} ({statusCounts.get(status) ?? 0})
            </option>
          ))}
        </select>
        <select
          aria-label="Country"
          value={filters.country}
          onChange={(event) => set({ country: event.target.value })}
          className={selectClass}
        >
          <option value="">Every country</option>
          {countries.map((code) => (
            <option key={code} value={code}>
              {countryName(code)}
            </option>
          ))}
        </select>
        <select
          aria-label="Occupation"
          value={filters.occupation}
          onChange={(event) => set({ occupation: event.target.value })}
          className={selectClass}
        >
          <option value="">Every occupation</option>
          {['student', 'young_professional', 'job_seeker', 'other'].map((value) => (
            <option key={value} value={value}>
              {humanize(value)}
            </option>
          ))}
        </select>
        <select
          aria-label="Joins"
          value={filters.participation}
          onChange={(event) => set({ participation: event.target.value })}
          className={selectClass}
        >
          <option value="">Alone or in a group</option>
          {['alone', 'group', 'team'].map((value) => (
            <option key={value} value={value}>
              {humanize(value)}
            </option>
          ))}
        </select>
        <label className="text-a-muted flex items-center gap-1.5 text-[0.8125rem]">
          From
          <input
            type="date"
            value={filters.from}
            onChange={(event) => set({ from: event.target.value })}
            className={cn(inputClass, 'h-9 w-auto')}
          />
        </label>
        <label className="text-a-muted flex items-center gap-1.5 text-[0.8125rem]">
          to
          <input
            type="date"
            value={filters.to}
            onChange={(event) => set({ to: event.target.value })}
            className={cn(inputClass, 'h-9 w-auto')}
          />
        </label>
        <label className="text-a-muted flex items-center gap-1.5 text-[0.8125rem]">
          <input
            type="checkbox"
            checked={filters.duplicates}
            onChange={(event) => set({ duplicates: event.target.checked })}
            className="accent-a-accent size-4"
          />
          Same email more than once
        </label>
        {filtered ? (
          <Button
            size="sm"
            variant="ghost"
            icon={<X aria-hidden="true" />}
            onClick={() => setFilters(NO_FILTERS)}
          >
            Clear filters
          </Button>
        ) : null}
      </div>

      {chosen.length ? (
        <div
          role="region"
          aria-label="Selected registrations"
          className="border-a-accent/40 bg-a-accent-soft flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2"
        >
          <span className="font-medium">{formatNumber(chosen.length)} selected</span>
          <Menu
            align="start"
            trigger={(props) => (
              <Button size="sm" {...props}>
                Set status
              </Button>
            )}
            items={STATUSES.map((status) => ({
              label: STATUS_LABELS[status],
              onSelect: () =>
                void setStatus(
                  chosen.map((row) => row.id),
                  status,
                ),
            }))}
          />
          <Button size="sm" icon={<ClipboardCopy aria-hidden="true" />} onClick={copyEmails}>
            Copy emails
          </Button>
          <Button size="sm" icon={<Download aria-hidden="true" />} onClick={() => download('csv')}>
            CSV
          </Button>
          <Button size="sm" icon={<Download aria-hidden="true" />} onClick={() => download('xlsx')}>
            Excel
          </Button>
          {isAdmin ? (
            <Button
              size="sm"
              variant="ghost"
              className="text-a-danger"
              icon={<Trash2 aria-hidden="true" />}
              onClick={() => void remove(chosen)}
            >
              Delete
            </Button>
          ) : null}
          <Button
            size="sm"
            variant="ghost"
            className="ml-auto"
            onClick={() => setSelected(new Set())}
          >
            Clear selection
          </Button>
        </div>
      ) : null}

      {query.isPending ? (
        <Skeleton className="h-[60vh]" />
      ) : query.isError ? (
        <StateMessage
          tone="error"
          title="The registrations could not be loaded"
          description={describeError(query.error)}
          onRetry={() => void query.refetch()}
        />
      ) : !all.length ? (
        <StateMessage
          title="No registrations yet"
          description="They appear here the moment someone registers."
        />
      ) : (
        <>
          <div
            ref={scroller}
            role="table"
            aria-label="Registrations"
            aria-rowcount={rows.length + 1}
            onScroll={(event) =>
              setView({
                top: event.currentTarget.scrollTop,
                height: event.currentTarget.clientHeight,
              })
            }
            className="border-a-border bg-a-surface relative h-[calc(100svh-20rem)] min-h-96 overflow-auto rounded-xl border"
          >
            <div
              role="row"
              aria-rowindex={1}
              className="border-a-border bg-a-raised sticky top-0 z-10 grid border-b"
              style={{ gridTemplateColumns: template, width }}
            >
              <div role="columnheader" className="flex items-center justify-center">
                <input
                  type="checkbox"
                  aria-label={allChosen ? 'Select none' : `Select all ${rows.length} shown`}
                  checked={allChosen}
                  onChange={() =>
                    setSelected(allChosen ? new Set() : new Set(rows.map((row) => row.id)))
                  }
                  className="accent-a-accent size-4"
                />
              </div>
              {columns.map((column) => (
                <div
                  key={column.id}
                  role="columnheader"
                  aria-sort={
                    sort.id === column.id ? (sort.desc ? 'descending' : 'ascending') : undefined
                  }
                >
                  <button
                    type="button"
                    onClick={() =>
                      setSort((current) => ({
                        id: column.id,
                        desc: current.id === column.id ? !current.desc : column.id === 'created_at',
                      }))
                    }
                    className="text-a-muted hover:text-a-text flex h-10 w-full items-center gap-1 px-3 text-left text-[0.8125rem] font-semibold"
                  >
                    {column.label}
                    {sort.id === column.id ? (
                      sort.desc ? (
                        <ArrowDown aria-hidden="true" className="size-3.5" />
                      ) : (
                        <ArrowUp aria-hidden="true" className="size-3.5" />
                      )
                    ) : null}
                  </button>
                </div>
              ))}
            </div>
            {rows.length ? (
              <div
                role="rowgroup"
                className="relative"
                style={{ height: rows.length * ROW, width }}
              >
                {rows.slice(first, last).map((row, offset) => {
                  const index = first + offset;
                  const isFresh = fresh.has(row.id);
                  const twice = (emailCounts.get(row.email) ?? 0) > 1;
                  return (
                    // A click anywhere on the row opens it; the name is the keyboard way in.
                    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/interactive-supports-focus
                    <div
                      key={row.id}
                      role="row"
                      aria-rowindex={index + 2}
                      aria-selected={selected.has(row.id)}
                      onClick={(event) => {
                        if (!(event.target as Element).closest('input, button, a'))
                          setParams({ open: row.id });
                      }}
                      className={cn(
                        'border-a-border hover:bg-a-hover absolute left-0 grid cursor-pointer items-center border-b',
                        selected.has(row.id) && 'bg-a-accent-soft/60',
                        isFresh &&
                          'bg-a-success-soft motion-safe:animate-[admin-fade-in_400ms_ease-out]',
                        openId === row.id && 'outline-a-accent outline-2 -outline-offset-2',
                      )}
                      style={{
                        top: index * ROW,
                        height: ROW,
                        gridTemplateColumns: template,
                        width,
                      }}
                    >
                      <div role="cell" className="flex items-center justify-center">
                        <input
                          type="checkbox"
                          aria-label={`Select ${row.full_name}`}
                          checked={selected.has(row.id)}
                          onChange={() => undefined}
                          onClick={(event) => toggle(index, event.shiftKey)}
                          className="accent-a-accent size-4"
                        />
                      </div>
                      {columns.map((column) => (
                        <div key={column.id} role="cell" className="truncate px-3 text-sm">
                          {column.id === 'full_name' ? (
                            <button
                              type="button"
                              onClick={() => setParams({ open: row.id })}
                              className="max-w-full truncate text-left font-medium hover:underline"
                            >
                              {row.full_name}
                              {isFresh ? (
                                <span className="bg-a-success ml-2 rounded px-1 text-[0.6875rem] text-white">
                                  New
                                </span>
                              ) : null}
                            </button>
                          ) : column.id === 'status' ? (
                            <StatusBadge status={row.status} />
                          ) : column.id === 'email' ? (
                            <span
                              title={twice ? 'This email registered more than once' : undefined}
                            >
                              {row.email}
                              {twice ? (
                                <span className="bg-a-warning-soft text-a-warning ml-1.5 rounded px-1 text-[0.6875rem]">
                                  ×{emailCounts.get(row.email)}
                                </span>
                              ) : null}
                            </span>
                          ) : (
                            column.text(row)
                          )}
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-a-muted p-6 text-center">No registration matches these filters.</p>
            )}
          </div>
          <p className="text-a-faint text-[0.8125rem]">
            {formatNumber(rows.length)} of {formatNumber(all.length)} shown · Shift-click to select
            a range · New registrations appear live.
          </p>
        </>
      )}

      <Dialog
        open={chooser}
        onClose={() => setChooser(false)}
        title="Columns"
        description="Choose what the table shows. Exports always include everything."
        size="sm"
        footer={
          <>
            <Button onClick={() => setPrefs({ registrationColumns: null })}>Reset</Button>
            <Button variant="primary" onClick={() => setChooser(false)}>
              Done
            </Button>
          </>
        }
      >
        <fieldset className="grid grid-cols-2 gap-2">
          <legend className="sr-only">Columns shown</legend>
          {COLUMNS_LIST.map((column) => (
            <label key={column.id} className="flex items-center gap-2">
              <input
                type="checkbox"
                className="accent-a-accent size-4"
                checked={columns.some((item) => item.id === column.id)}
                disabled={column.id === 'full_name'}
                onChange={(event) => {
                  const ids = columns.map((item) => item.id);
                  setPrefs({
                    registrationColumns: event.target.checked
                      ? COLUMNS_LIST.map((c) => c.id).filter(
                          (id) => id === column.id || ids.includes(id),
                        )
                      : ids.filter((id) => id !== column.id),
                  });
                }}
              />
              {column.label}
            </label>
          ))}
        </fieldset>
      </Dialog>

      {openRow ? (
        <Details
          key={openRow.id}
          row={openRow}
          all={all}
          duplicates={emailCounts.get(openRow.email) ?? 1}
          position={
            openIndex >= 0
              ? `${formatNumber(openIndex + 1)} of ${formatNumber(rows.length)}`
              : 'Not in the current filter'
          }
          onMove={(step) => {
            const next = rows[(Math.max(0, openIndex) + step + rows.length) % rows.length];
            if (next) {
              void mayLeave().then((ok) => ok && setParams({ open: next.id }, { replace: true }));
              scroller.current?.scrollTo({ top: Math.max(0, rows.indexOf(next) * ROW - 120) });
            }
          }}
          onOpen={(id) => void mayLeave().then((ok) => ok && setParams({ open: id }))}
          onClose={() => void mayLeave().then((ok) => ok && setParams({}))}
          onStatus={(ids, status) => void setStatus(ids, status)}
          onDelete={(targets) => void remove(targets)}
        />
      ) : null}
    </div>
  );
}
