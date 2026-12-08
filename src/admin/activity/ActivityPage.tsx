import { useInfiniteQuery } from '@tanstack/react-query';
import { ChevronRight, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { cn } from '@/lib/cn';
import { db, type HistoryEntry } from '../content/api';
import { TABLE_NAMES } from '../dashboard/queries';
import { useTeam } from '../data/team';
import { describeError } from '../lib/errors';
import { formatDateTime, humanize, timeAgo } from '../lib/format';
import { Button } from '../ui/Button';
import { PageHeader } from '../ui/Card';
import { confirmAction } from '../ui/confirm';
import { inputClass } from '../ui/Field';
import { Skeleton } from '../ui/Skeleton';
import { StateMessage } from '../ui/StateMessage';
import { toast } from '../ui/toast';

interface Entry extends HistoryEntry {
  table_name: string;
  row_id: string;
}

const PAGE = 50;
const HIDDEN = new Set(['created_at', 'updated_at', 'id']);
const NAME_FIELDS = [
  'name',
  'title',
  'question',
  'label',
  'author_name',
  'caption',
  'key',
  'event_name',
];
const SCREENS: Record<string, string> = {
  speakers: '/admin/speakers',
  partners: '/admin/partners',
  partnership_packages: '/admin/packages',
  gallery_photos: '/admin/gallery',
  faqs: '/admin/faqs',
  key_figures: '/admin/figures',
  testimonials: '/admin/testimonials',
  hackathon_items: '/admin/hackathon',
  nav_links: '/admin/menus',
  cookie_items: '/admin/cookies',
  sessions: '/admin/agenda',
  agenda_days: '/admin/agenda?part=days',
  tracks: '/admin/agenda?part=tracks',
  page_texts: '/admin/content',
  site_strings: '/admin/copy',
  event_settings: '/admin/settings',
};

function itemName(entry: Entry): string {
  const data: Record<string, unknown> = entry.new_data ?? entry.old_data ?? {};
  for (const field of NAME_FIELDS)
    if (typeof data[field] === 'string' && data[field]) return String(data[field]);
  return '';
}

function show(value: unknown): string {
  if (value === null || value === undefined || value === '') return '(empty)';
  if (typeof value === 'object') {
    const image = value as { path?: string; alt?: string };
    if (image.path)
      return `Image ${image.path.split('/').pop()}${image.alt ? ` (“${image.alt}”)` : ''}`;
    return JSON.stringify(value);
  }
  const text = String(value);
  return text.length > 280 ? `${text.slice(0, 280)}…` : text;
}

function Diff({ entry }: { entry: Entry }) {
  const before: Record<string, unknown> = entry.old_data ?? {};
  const after: Record<string, unknown> = entry.new_data ?? {};
  const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter(
    (key) =>
      !HIDDEN.has(key) &&
      (entry.action !== 'update' ||
        JSON.stringify(before[key] ?? null) !== JSON.stringify(after[key] ?? null)),
  );
  if (!keys.length)
    return <p className="text-a-muted">No visible change (only the order or the time stamp).</p>;
  return (
    <table className="w-full table-fixed text-[0.8125rem]">
      <thead className="text-a-muted text-left">
        <tr>
          <th scope="col" className="w-36 py-1 font-medium">
            Field
          </th>
          {entry.action !== 'insert' ? (
            <th scope="col" className="py-1 font-medium">
              Before
            </th>
          ) : null}
          {entry.action !== 'delete' ? (
            <th scope="col" className="py-1 font-medium">
              After
            </th>
          ) : null}
        </tr>
      </thead>
      <tbody className="align-top">
        {keys.map((key) => (
          <tr key={key} className="border-a-border border-t">
            <th scope="row" className="py-1.5 pr-2 text-left font-medium">
              {humanize(key)}
            </th>
            {entry.action !== 'insert' ? (
              <td className="bg-a-danger-soft/40 py-1.5 pr-2 break-words whitespace-pre-wrap">
                {show(before[key])}
              </td>
            ) : null}
            {entry.action !== 'delete' ? (
              <td className="bg-a-success-soft/40 py-1.5 break-words whitespace-pre-wrap">
                {show(after[key])}
              </td>
            ) : null}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Every change to the site's content: who, when, what exactly, and a way to undo it. */
export default function ActivityPage() {
  const team = useTeam();
  const [table, setTable] = useState('');
  const [person, setPerson] = useState('');
  const [open, setOpen] = useState<Set<number>>(() => new Set());
  const query = useInfiniteQuery({
    queryKey: ['admin', 'activity', 'log', table, person],
    initialPageParam: 0,
    getNextPageParam: (last: Entry[], pages) =>
      last.length === PAGE ? pages.length * PAGE : undefined,
    queryFn: async ({ pageParam }) => {
      let request = db
        .from('content_history')
        .select('id, table_name, row_id, action, old_data, new_data, changed_by, changed_at')
        .order('changed_at', { ascending: false })
        .range(pageParam, pageParam + PAGE - 1);
      if (table) request = request.eq('table_name', table);
      if (person === 'database') request = request.is('changed_by', null);
      else if (person) request = request.eq('changed_by', person);
      const { data, error } = await request;
      if (error) throw error;
      return data as Entry[];
    },
  });
  const entries = query.data?.pages.flat() ?? [];

  const revert = async (entry: Entry) => {
    const what = `${TABLE_NAMES[entry.table_name] ?? 'an item'}${itemName(entry) ? ` (“${itemName(entry)}”)` : ''}`;
    const ok = await confirmAction({
      title: 'Undo this change?',
      description:
        entry.action === 'insert'
          ? `This deletes ${what} again.`
          : entry.action === 'delete'
            ? `This puts ${what} back.`
            : `This puts back the values from before the change to ${what}. It only works while nobody has changed it since.`,
      confirmLabel: 'Undo the change',
      tone: 'primary',
    });
    if (!ok) return;
    const { error } = await db.rpc('revert_content_change', { change_id: entry.id });
    if (error) toast.error('Not undone', { description: describeError(error) });
    else toast.success('Change undone · live', { description: 'The undo is itself in the log.' });
    void query.refetch();
  };

  const toggle = (id: number) =>
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Activity log"
        description="Every change to the content, newest first. Open one to see exactly what changed."
      />
      <div className="flex flex-wrap gap-2">
        <select
          aria-label="What"
          value={table}
          onChange={(event) => setTable(event.target.value)}
          className={cn(inputClass, 'h-9 w-auto')}
        >
          <option value="">Everything</option>
          {Object.keys(SCREENS).map((name) => (
            <option key={name} value={name}>
              {humanize(TABLE_NAMES[name]?.replace(/^(a|an) /, '') ?? name)}
            </option>
          ))}
        </select>
        <select
          aria-label="Who"
          value={person}
          onChange={(event) => setPerson(event.target.value)}
          className={cn(inputClass, 'h-9 w-auto')}
        >
          <option value="">Anyone</option>
          {[...(team.data?.values() ?? [])].map((member) => (
            <option key={member.id} value={member.id}>
              {member.name || member.email}
            </option>
          ))}
          <option value="database">Directly in the database</option>
        </select>
      </div>
      {query.isPending ? (
        <div className="space-y-2">
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
        </div>
      ) : query.isError ? (
        <StateMessage
          tone="error"
          title="The log could not be loaded"
          description={describeError(query.error)}
          onRetry={() => void query.refetch()}
        />
      ) : !entries.length ? (
        <StateMessage
          title="No changes yet"
          description="Every change made in the admin (or directly in the database) appears here."
        />
      ) : (
        <ol className="border-a-border bg-a-surface divide-a-border divide-y rounded-xl border">
          {entries.map((entry) => {
            const who = entry.changed_by
              ? team.data?.get(entry.changed_by)?.name ||
                team.data?.get(entry.changed_by)?.email ||
                'A former team member'
              : null;
            const verb =
              entry.action === 'insert'
                ? 'added'
                : entry.action === 'delete'
                  ? 'deleted'
                  : 'edited';
            const thing = TABLE_NAMES[entry.table_name] ?? entry.table_name;
            const name = itemName(entry);
            const screen = SCREENS[entry.table_name];
            const link =
              screen &&
              entry.action !== 'delete' &&
              /^[0-9a-f-]{36}$/.test(entry.row_id) &&
              !['page_texts', 'site_strings', 'event_settings'].includes(entry.table_name)
                ? `${screen}${screen.includes('?') ? '&' : '?'}edit=${entry.row_id}`
                : screen;
            const expanded = open.has(entry.id);
            return (
              <li key={entry.id} className="px-4 py-3">
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => toggle(entry.id)}
                    className="flex min-w-0 flex-1 items-start gap-2 text-left"
                  >
                    <ChevronRight
                      aria-hidden="true"
                      className={cn(
                        'text-a-faint mt-0.5 size-4 shrink-0 transition-transform',
                        expanded && 'rotate-90',
                      )}
                    />
                    <span className="min-w-0">
                      <span className="block">
                        {who ? <span className="font-medium">{who}</span> : null}{' '}
                        {who ? verb : `${verb.charAt(0).toUpperCase()}${verb.slice(1)}`} {thing}
                        {name ? (
                          <span className="text-a-muted">
                            {' '}
                            · {name.length > 60 ? `${name.slice(0, 60)}…` : name}
                          </span>
                        ) : null}
                        {who ? null : <span className="text-a-muted"> · in the database</span>}
                      </span>
                      <span className="text-a-faint block text-[0.75rem]">
                        {timeAgo(entry.changed_at)} · {formatDateTime(entry.changed_at)}
                      </span>
                    </span>
                  </button>
                  {link ? (
                    <Link
                      to={link}
                      className="text-a-accent-text shrink-0 text-[0.8125rem] hover:underline"
                    >
                      Open
                    </Link>
                  ) : null}
                  <Button
                    size="sm"
                    icon={<RotateCcw aria-hidden="true" />}
                    onClick={() => void revert(entry)}
                  >
                    Undo
                  </Button>
                </div>
                {expanded ? (
                  <div className="mt-3 pl-6">
                    <Diff entry={entry} />
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>
      )}
      {query.hasNextPage ? (
        <Button onClick={() => void query.fetchNextPage()} disabled={query.isFetchingNextPage}>
          {query.isFetchingNextPage ? 'Loading…' : 'Show older changes'}
        </Button>
      ) : null}
    </div>
  );
}
