import {
  DndContext,
  PointerSensor,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ClipboardCopy,
  Columns3,
  Download,
  Inbox,
  MailOpen,
  Reply,
  Search,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { cn } from '@/lib/cn';
import type { Database } from '@/lib/database.types';
import { useMediaQuery } from '@/lib/useMediaQuery';
import { supabase } from '@/lib/supabase';
import { useStaff } from '../auth/context';
import { describeError } from '../lib/errors';
import { exportSheet } from '../lib/export';
import { formatDateTime, formatNumber, timeAgo } from '../lib/format';
import { mayLeave, useUnsaved } from '../lib/unsaved';
import { Button } from '../ui/Button';
import { PageHeader } from '../ui/Card';
import { confirmAction } from '../ui/confirm';
import { inputClass } from '../ui/Field';
import { Menu } from '../ui/Menu';
import { Sheet } from '../ui/Sheet';
import { Skeleton } from '../ui/Skeleton';
import { StateMessage } from '../ui/StateMessage';
import { toast } from '../ui/toast';

type Inquiry = Omit<Database['public']['Tables']['partner_inquiries']['Row'], 'honeypot'>;

const STAGES = ['new', 'contacted', 'negotiating', 'confirmed', 'declined'] as const;
type Stage = (typeof STAGES)[number];
const STAGE_LABELS: Record<Stage, string> = {
  new: 'New',
  contacted: 'Contacted',
  negotiating: 'In talks',
  confirmed: 'Confirmed',
  declined: 'Declined',
};
const STAGE_STYLES: Record<Stage, string> = {
  new: 'bg-a-accent-soft text-a-accent-text',
  contacted: 'bg-a-warning-soft text-a-warning',
  negotiating: 'bg-a-warning-soft text-a-warning',
  confirmed: 'bg-a-success-soft text-a-success',
  declined: 'bg-a-hover text-a-muted',
};
const KEY = ['admin', 'inquiries', 'all'] as const;

function StageBadge({ stage }: { stage: string }) {
  return (
    <span
      className={cn(
        'rounded-full px-2 py-0.5 text-[0.75rem] font-medium whitespace-nowrap',
        STAGE_STYLES[stage as Stage] ?? 'bg-a-hover',
      )}
    >
      {STAGE_LABELS[stage as Stage] ?? stage}
    </span>
  );
}

const replyLink = (row: Inquiry) =>
  `mailto:${row.email}?subject=${encodeURIComponent(`Partnering with YouthSpeak Forum Europe · ${row.company}`)}&body=${encodeURIComponent(`Dear ${row.contact_name},\n\nThank you for your interest in partnering with YouthSpeak Forum Europe.\n\n\n\n> ${row.message.split('\n').join('\n> ')}`)}`;

function useInquiries() {
  return useQuery({
    queryKey: KEY,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('partner_inquiries')
        .select(
          'id, created_at, updated_at, company, contact_name, email, phone, package_interest, message, consent, consent_timestamp, consent_policy_version, status, status_changed_at, read_at, admin_notes, referrer_domain, utm_source, utm_medium, utm_campaign',
        )
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

/** One inquiry: the message, its stage, notes and a prepared reply. */
function Detail({
  row,
  onChange,
  onDelete,
}: {
  row: Inquiry;
  onChange: (id: string, values: Partial<Inquiry>, message?: string) => void;
  onDelete: (row: Inquiry) => void;
}) {
  const { isAdmin } = useStaff();
  const [notes, setNotes] = useState(row.admin_notes);
  useUnsaved(`inquiry-notes:${row.id}`, notes !== row.admin_notes);
  const source = [
    row.utm_source || row.referrer_domain || 'Direct',
    row.utm_medium,
    row.utm_campaign,
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={`stage-${row.id}`} className="text-a-muted text-[0.8125rem]">
          Stage
        </label>
        <select
          id={`stage-${row.id}`}
          value={row.status}
          onChange={(event) =>
            onChange(
              row.id,
              { status: event.target.value },
              `Moved to ${STAGE_LABELS[event.target.value as Stage]}`,
            )
          }
          className={cn(inputClass, 'h-9 w-auto')}
        >
          {STAGES.map((stage) => (
            <option key={stage} value={stage}>
              {STAGE_LABELS[stage]}
            </option>
          ))}
        </select>
        <a
          href={replyLink(row)}
          className="bg-a-accent hover:bg-a-accent-hover ml-auto inline-flex h-9 items-center gap-1.5 rounded-md px-3.5 text-sm font-medium text-white [&_svg]:size-4"
        >
          <Reply aria-hidden="true" /> Reply by email
        </a>
      </div>
      <dl className="grid grid-cols-[8rem_minmax(0,1fr)] gap-x-3 gap-y-1.5">
        {(
          [
            ['Contact', row.contact_name],
            [
              'Email',
              <a
                key="e"
                href={`mailto:${row.email}`}
                className="text-a-accent-text hover:underline"
              >
                {row.email}
              </a>,
            ],
            [
              'Phone',
              row.phone ? (
                <a
                  key="p"
                  href={`tel:${row.phone.replace(/\s+/g, '')}`}
                  className="hover:underline"
                >
                  {row.phone}
                </a>
              ) : (
                '—'
              ),
            ],
            ['Interested in', row.package_interest || '—'],
            ['Received', `${formatDateTime(row.created_at)} (${timeAgo(row.created_at)})`],
            ['Came from', source],
            [
              'Consent',
              row.consent_timestamp
                ? `${formatDateTime(row.consent_timestamp)} · privacy policy v${row.consent_policy_version ?? '?'}`
                : 'Given',
            ],
          ] as [string, React.ReactNode][]
        ).map(([term, value]) => (
          <div key={term} className="contents">
            <dt className="text-a-muted">{term}</dt>
            <dd className="break-words">{value}</dd>
          </div>
        ))}
      </dl>
      <blockquote className="border-a-border bg-a-bg rounded-lg border p-4 leading-relaxed whitespace-pre-wrap">
        {row.message}
      </blockquote>
      <div className="space-y-2">
        <label htmlFor={`notes-${row.id}`} className="font-medium">
          Notes for the team
        </label>
        <textarea
          id={`notes-${row.id}`}
          value={notes}
          maxLength={5000}
          rows={4}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="Calls, agreements, next steps…"
          className={cn(inputClass, 'h-auto py-2')}
        />
        <Button
          size="sm"
          variant="primary"
          disabled={notes === row.admin_notes}
          onClick={() => onChange(row.id, { admin_notes: notes }, 'Notes saved')}
        >
          Save notes
        </Button>
      </div>
      <div className="border-a-border flex flex-wrap gap-2 border-t pt-4">
        <Button
          size="sm"
          icon={<MailOpen aria-hidden="true" />}
          onClick={() => onChange(row.id, { read_at: null }, 'Marked as unread')}
        >
          Mark as unread
        </Button>
        <Button
          size="sm"
          icon={<ClipboardCopy aria-hidden="true" />}
          onClick={() =>
            void navigator.clipboard.writeText(row.email).then(() => toast.success('Email copied'))
          }
        >
          Copy email
        </Button>
        {isAdmin ? (
          <Button
            size="sm"
            variant="ghost"
            className="text-a-danger ml-auto"
            icon={<Trash2 aria-hidden="true" />}
            onClick={() => onDelete(row)}
          >
            Delete
          </Button>
        ) : null}
      </div>
    </div>
  );
}

function Card({
  row,
  onOpen,
  onMove,
}: {
  row: Inquiry;
  onOpen: () => void;
  onMove: (stage: Stage) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: row.id });
  return (
    <li
      ref={setNodeRef}
      style={transform ? { transform: `translate(${transform.x}px, ${transform.y}px)` } : undefined}
      className={cn(
        'border-a-border bg-a-surface rounded-lg border p-3 shadow-sm',
        isDragging && 'shadow-a-pop relative z-20 rotate-1',
      )}
    >
      <div className="flex items-start gap-2">
        <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-left">
          <span className={cn('block truncate', !row.read_at && 'font-semibold')}>
            {!row.read_at ? (
              <span
                className="bg-a-accent mr-1.5 inline-block size-2 rounded-full"
                aria-label="Unread"
              />
            ) : null}
            {row.company}
          </span>
          <span className="text-a-muted block truncate text-[0.8125rem]">
            {row.contact_name} · {timeAgo(row.created_at)}
          </span>
        </button>
        <span
          {...listeners}
          {...attributes}
          aria-label={`Drag ${row.company} to another stage`}
          className="text-a-faint hover:text-a-text cursor-grab touch-none px-1 select-none"
        >
          ⠿
        </span>
      </div>
      <select
        aria-label={`Stage of ${row.company}`}
        value={row.status}
        onChange={(event) => onMove(event.target.value as Stage)}
        className={cn(inputClass, 'mt-2 h-8 text-[0.8125rem]')}
      >
        {STAGES.map((stage) => (
          <option key={stage} value={stage}>
            {STAGE_LABELS[stage]}
          </option>
        ))}
      </select>
    </li>
  );
}

function Column({
  stage,
  rows,
  onOpen,
  onMove,
}: {
  stage: Stage;
  rows: Inquiry[];
  onOpen: (id: string) => void;
  onMove: (id: string, stage: Stage) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  return (
    <section
      ref={setNodeRef}
      aria-label={STAGE_LABELS[stage]}
      className={cn(
        'bg-a-bg border-a-border flex min-h-48 w-72 shrink-0 flex-col rounded-xl border p-2',
        isOver && 'border-a-accent bg-a-accent-soft',
      )}
    >
      <h2 className="flex items-center justify-between px-1.5 pb-2 text-[0.8125rem] font-semibold">
        {STAGE_LABELS[stage]} <span className="text-a-muted tabular-nums">{rows.length}</span>
      </h2>
      <ul className="space-y-2">
        {rows.map((row) => (
          <Card
            key={row.id}
            row={row}
            onOpen={() => onOpen(row.id)}
            onMove={(next) => onMove(row.id, next)}
          />
        ))}
      </ul>
    </section>
  );
}

/** Partnership inquiries: an inbox with read/unread, and a pipeline by stage. */
export default function InquiriesPage() {
  const queryClient = useQueryClient();
  const query = useInquiries();
  const [params, setParams] = useSearchParams();
  const view = params.get('view') === 'pipeline' ? 'pipeline' : 'inbox';
  const openId = params.get('open');
  const [search, setSearch] = useState('');
  const [stage, setStage] = useState('');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));
  const wide = useMediaQuery('(min-width: 1024px)');

  const all = useMemo(() => query.data ?? [], [query.data]);
  const needle = search.trim().toLowerCase();
  const rows = all.filter(
    (row) =>
      (!needle ||
        `${row.company} ${row.contact_name} ${row.email} ${row.message}`
          .toLowerCase()
          .includes(needle)) &&
      (!stage || row.status === stage) &&
      (!unreadOnly || !row.read_at),
  );
  const open = all.find((row) => row.id === openId);
  const unread = all.filter((row) => !row.read_at).length;

  const change = async (id: string, values: Partial<Inquiry>, message?: string) => {
    queryClient.setQueryData<Inquiry[]>(KEY, (old) =>
      old?.map((row) => (row.id === id ? { ...row, ...values } : row)),
    );
    const { error } = await supabase.from('partner_inquiries').update(values).eq('id', id);
    if (error) {
      void queryClient.invalidateQueries({ queryKey: KEY });
      toast.error('Not saved', { description: describeError(error) });
      return;
    }
    void queryClient.invalidateQueries({ queryKey: ['admin', 'inquiries-unread'] });
    if (message) toast.success(message);
  };

  const show = (id: string | null) =>
    void mayLeave().then((ok) => {
      if (!ok) return;
      const next = new URLSearchParams(params);
      if (id) next.set('open', id);
      else next.delete('open');
      setParams(next);
      const row = all.find((item) => item.id === id);
      if (row && !row.read_at) void change(row.id, { read_at: new Date().toISOString() });
    });

  const remove = async (row: Inquiry) => {
    const ok = await confirmAction({
      title: `Delete the inquiry from ${row.company}?`,
      description: 'This cannot be undone.',
      confirmLabel: 'Delete',
    });
    if (!ok) return;
    const { error } = await supabase.from('partner_inquiries').delete().eq('id', row.id);
    if (error) {
      toast.error('Not deleted', { description: describeError(error) });
      return;
    }
    queryClient.setQueryData<Inquiry[]>(KEY, (old) => old?.filter((item) => item.id !== row.id));
    show(null);
    toast.success('Inquiry deleted');
  };

  const download = (format: 'csv' | 'xlsx') =>
    void exportSheet(
      {
        name: 'Partnership inquiries',
        columns: [
          'Received',
          'Company',
          'Contact',
          'Email',
          'Phone',
          'Interested in',
          'Stage',
          'Read',
          'Message',
          'Notes',
          'Source',
          'Campaign',
        ],
        rows: rows.map((row) => [
          row.created_at,
          row.company,
          row.contact_name,
          row.email,
          row.phone,
          row.package_interest,
          STAGE_LABELS[row.status as Stage] ?? row.status,
          row.read_at ? 'Yes' : 'No',
          row.message,
          row.admin_notes,
          row.utm_source || row.referrer_domain,
          row.utm_campaign,
        ]),
      },
      format,
      'partnership-inquiries',
    );

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    const target = over?.id as Stage | undefined;
    const row = all.find((item) => item.id === active.id);
    if (row && target && row.status !== target)
      void change(row.id, { status: target }, `${row.company}: ${STAGE_LABELS[target]}`);
  };

  const detail = open ? (
    <Detail
      key={open.id}
      row={open}
      onChange={(id, values, message) => void change(id, values, message)}
      onDelete={(row) => void remove(row)}
    />
  ) : null;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Partnership inquiries"
        description={
          query.isSuccess
            ? `${formatNumber(all.length)} inquiries · ${formatNumber(unread)} unread`
            : 'Companies that want to partner with the forum.'
        }
        actions={
          <>
            <div
              role="group"
              aria-label="View"
              className="border-a-border flex rounded-md border p-0.5"
            >
              {(['inbox', 'pipeline'] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={view === item}
                  onClick={() => setParams(item === 'inbox' ? {} : { view: item })}
                  className={cn(
                    'flex items-center gap-1.5 rounded px-2.5 py-1 text-sm [&_svg]:size-4',
                    view === item ? 'bg-a-hover text-a-text font-medium' : 'text-a-muted',
                  )}
                >
                  {item === 'inbox' ? (
                    <Inbox aria-hidden="true" />
                  ) : (
                    <Columns3 aria-hidden="true" />
                  )}
                  {item === 'inbox' ? 'Inbox' : 'Pipeline'}
                </button>
              ))}
            </div>
            <Menu
              trigger={(props) => (
                <Button icon={<Download aria-hidden="true" />} disabled={!rows.length} {...props}>
                  Export
                </Button>
              )}
              items={[
                { label: `CSV (${rows.length})`, onSelect: () => download('csv') },
                { label: `Excel (${rows.length})`, onSelect: () => download('xlsx') },
              ]}
            />
          </>
        }
      />
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative w-full sm:w-64">
          <span className="sr-only">Search inquiries</span>
          <Search
            aria-hidden="true"
            className="text-a-faint absolute top-1/2 left-3 size-4 -translate-y-1/2"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Company, name, email, message…"
            className={cn(inputClass, 'h-9 pl-9')}
          />
        </label>
        {view === 'inbox' ? (
          <>
            <select
              aria-label="Stage"
              value={stage}
              onChange={(event) => setStage(event.target.value)}
              className={cn(inputClass, 'h-9 w-auto')}
            >
              <option value="">Every stage</option>
              {STAGES.map((item) => (
                <option key={item} value={item}>
                  {STAGE_LABELS[item]}
                </option>
              ))}
            </select>
            <label className="text-a-muted flex items-center gap-1.5 text-[0.8125rem]">
              <input
                type="checkbox"
                checked={unreadOnly}
                onChange={(event) => setUnreadOnly(event.target.checked)}
                className="accent-a-accent size-4"
              />
              Unread only
            </label>
          </>
        ) : null}
      </div>

      {query.isPending ? (
        <Skeleton className="h-96" />
      ) : query.isError ? (
        <StateMessage
          tone="error"
          title="The inquiries could not be loaded"
          description={describeError(query.error)}
          onRetry={() => void query.refetch()}
        />
      ) : !all.length ? (
        <StateMessage
          title="No inquiries yet"
          description="They appear here the moment a company sends the form on Partner with us."
        />
      ) : view === 'pipeline' ? (
        <DndContext sensors={sensors} collisionDetection={pointerWithin} onDragEnd={onDragEnd}>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {STAGES.map((item) => (
              <Column
                key={item}
                stage={item}
                rows={rows.filter((row) => row.status === item)}
                onOpen={(id) => show(id)}
                onMove={(id, next) =>
                  void change(id, { status: next }, `Moved to ${STAGE_LABELS[next]}`)
                }
              />
            ))}
          </div>
        </DndContext>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-[22rem_minmax(0,1fr)]">
          <ul
            aria-label="Inquiries"
            className="border-a-border bg-a-surface divide-a-border max-h-[calc(100svh-16rem)] divide-y overflow-y-auto rounded-xl border"
          >
            {rows.map((row) => (
              <li key={row.id}>
                <button
                  type="button"
                  aria-current={row.id === openId ? 'true' : undefined}
                  onClick={() => show(row.id)}
                  className={cn(
                    'hover:bg-a-hover block w-full px-4 py-3 text-left',
                    row.id === openId && 'bg-a-accent-soft',
                  )}
                >
                  <span className="flex items-center gap-2">
                    {!row.read_at ? (
                      <span
                        className="bg-a-accent size-2 shrink-0 rounded-full"
                        aria-label="Unread"
                      />
                    ) : null}
                    <span
                      className={cn('min-w-0 flex-1 truncate', !row.read_at && 'font-semibold')}
                    >
                      {row.company}
                    </span>
                    <span className="text-a-faint shrink-0 text-[0.75rem]">
                      {timeAgo(row.created_at)}
                    </span>
                  </span>
                  <span className="text-a-muted mt-0.5 flex items-center gap-2 text-[0.8125rem]">
                    <span className="min-w-0 flex-1 truncate">
                      {row.contact_name} · {row.message.slice(0, 80)}
                    </span>
                    <StageBadge stage={row.status} />
                  </span>
                </button>
              </li>
            ))}
            {!rows.length ? (
              <li className="text-a-muted p-6 text-center">Nothing matches.</li>
            ) : null}
          </ul>
          <div className="border-a-border bg-a-surface hidden rounded-xl border p-5 lg:block">
            {open ? (
              <>
                <h2 className="text-lg font-semibold">{open.company}</h2>
                <p className="text-a-muted mb-4 text-[0.8125rem]">
                  <StageBadge stage={open.status} /> · {open.contact_name}
                </p>
                {detail}
              </>
            ) : (
              <StateMessage
                title="Choose an inquiry"
                description="Its message, stage and notes show here."
              />
            )}
          </div>
        </div>
      )}

      {/* On small screens, and in the pipeline, the inquiry opens in a panel. */}
      {open && (view === 'pipeline' || !wide) ? (
        <Sheet
          open
          onClose={() => show(null)}
          title={open.company}
          meta={
            <>
              {open.contact_name} · {timeAgo(open.created_at)}
            </>
          }
        >
          {detail}
        </Sheet>
      ) : null}
      <span className="sr-only" aria-live="polite">
        {unread ? `${unread} unread` : ''}
      </span>
    </div>
  );
}
