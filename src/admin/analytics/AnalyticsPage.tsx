import { useQuery } from '@tanstack/react-query';
import { ArrowDownRight, ArrowUpRight, Download, Radio } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/cn';
import { supabase } from '@/lib/supabase';
import { AreaChart } from '../charts/AreaChart';
import { BarList } from '../charts/BarList';
import { useAdminSettings } from '../data/settings';
import { describeError } from '../lib/errors';
import { exportSheet, toCsv, download } from '../lib/export';
import {
  addDays,
  countryName,
  dayInZone,
  DEFAULT_ZONE,
  formatDay,
  formatNumber,
  timeAgo,
} from '../lib/format';
import { Button } from '../ui/Button';
import { Card, CardHeader, PageHeader } from '../ui/Card';
import { Dialog } from '../ui/Dialog';
import { inputClass } from '../ui/Field';
import { Menu } from '../ui/Menu';
import { Skeleton } from '../ui/Skeleton';
import { StateMessage } from '../ui/StateMessage';

interface Totals {
  views: number;
  visitors: number;
  sessions: number;
  bounces: number;
  engaged_seconds: number;
}
interface Row extends Totals {
  value: string;
}
interface Point {
  t: string;
  views: number;
  visitors: number;
  sessions?: number;
}
interface Analytics {
  range: {
    from: string;
    to: string;
    days: number;
    granularity: 'hour' | 'day';
    previous_from: string;
    previous_to: string;
  };
  first_day: string | null;
  updated_at: string | null;
  totals: Totals;
  previous: Totals;
  series: Point[];
  pages: Row[];
  sources: Row[];
  campaigns: Row[];
  countries: Row[];
  devices: Row[];
  browsers: Row[];
  operating_systems: Row[];
  funnel: {
    visitors: number;
    registration: { page_visitors: number; completions: number };
    inquiry: { page_visitors: number; completions: number };
    by_source: { source: string; visitors: number; registrations: number; inquiries: number }[];
  };
  consent: {
    decisions: number;
    accept_all: number;
    reject_all: number;
    custom: number;
    withdraw: number;
    browsers: number;
    analytics_accepted: number;
  };
}

const PRESETS = [
  { id: 'today', label: 'Today', days: 1, back: 0 },
  { id: 'yesterday', label: 'Yesterday', days: 1, back: 1 },
  { id: '7d', label: '7 days', days: 7, back: 0 },
  { id: '30d', label: '30 days', days: 30, back: 0 },
  { id: '90d', label: '90 days', days: 90, back: 0 },
  { id: '12m', label: '12 months', days: 365, back: 0 },
] as const;

const METRICS = [
  { id: 'visitors', label: 'Visitors' },
  { id: 'views', label: 'Page views' },
  { id: 'sessions', label: 'Visits' },
] as const;

function useAnalytics(from: string, to: string, enabled = true) {
  return useQuery({
    queryKey: ['admin', 'analytics', from, to],
    enabled,
    staleTime: 60_000,
    refetchInterval: 120_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_analytics', { from_day: from, to_day: to });
      if (error) throw error;
      return data as unknown as Analytics;
    },
  });
}

const duration = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0s';
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return m ? `${m}m ${s}s` : `${s}s`;
};
const rate = (part: number, whole: number) =>
  whole ? `${Math.round((part / whole) * 100)}%` : '—';

function Delta({ now, before, invert }: { now: number; before: number; invert?: boolean }) {
  if (!before && !now) return null;
  if (!before) return <span className="text-a-success text-[0.8125rem]">new</span>;
  const change = (now - before) / before;
  const good = invert ? change < 0 : change > 0;
  const Icon = change >= 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cn(
        'inline-flex items-center text-[0.8125rem] font-medium',
        Math.abs(change) < 0.005 ? 'text-a-muted' : good ? 'text-a-success' : 'text-a-danger',
      )}
    >
      <Icon aria-hidden="true" className="size-3.5" />
      {Math.abs(Math.round(change * 100))}%
      <span className="sr-only"> {change >= 0 ? 'more' : 'less'} than the period before</span>
    </span>
  );
}

function Kpi({
  label,
  value,
  delta,
  hint,
}: {
  label: string;
  value: string;
  delta: React.ReactNode;
  hint?: string;
}) {
  return (
    <Card className="p-4">
      <p className="text-a-muted text-[0.8125rem]">{label}</p>
      <p className="mt-1 flex items-baseline gap-2">
        <span className="text-2xl font-semibold tabular-nums">{value}</span>
        {delta}
      </p>
      {hint ? <p className="text-a-faint mt-0.5 text-[0.75rem]">{hint}</p> : null}
    </Card>
  );
}

function Tabbed({
  title,
  tabs,
}: {
  title: string;
  tabs: { id: string; label: string; items: Row[]; name?: (value: string) => string }[];
}) {
  const [active, setActive] = useState(tabs[0]?.id ?? '');
  const tab = tabs.find((item) => item.id === active) ?? tabs[0];
  return (
    <Card className="p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-semibold">{title}</h2>
        {tabs.length > 1 ? (
          <div role="group" aria-label={`${title}: show`} className="flex gap-1">
            {tabs.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={item.id === tab?.id}
                onClick={() => setActive(item.id)}
                className={cn(
                  'rounded px-2 py-0.5 text-[0.8125rem]',
                  item.id === tab?.id ? 'bg-a-hover text-a-text font-medium' : 'text-a-muted',
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>
      <BarList
        items={(tab?.items ?? []).slice(0, 10).map((row) => ({
          key: row.value || '(none)',
          label: tab?.name?.(row.value) ?? (row.value || 'Direct / none'),
          value: row.visitors,
        }))}
        empty="No visits in this period."
      />
    </Card>
  );
}

/** Visits to the site (from visitors who accepted analytics): when, where from, what they read, and what they did. */
export default function AnalyticsPage() {
  const settings = useAdminSettings();
  const zone = settings.data?.timezone ?? DEFAULT_ZONE;
  const today = dayInZone(new Date(), zone);
  const [preset, setPreset] = useState<string>('30d');
  const [custom, setCustom] = useState({ from: addDays(today, -29), to: today });
  const [metric, setMetric] = useState<(typeof METRICS)[number]['id']>('visitors');
  const [page, setPage] = useState<string | null>(null);

  const chosen = PRESETS.find((item) => item.id === preset);
  const to = chosen ? addDays(today, -chosen.back) : custom.to;
  const from = chosen ? addDays(to, -(chosen.days - 1)) : custom.from;
  const query = useAnalytics(from, to, from <= to);
  const data = query.data;
  const previous = useAnalytics(
    data?.range.previous_from ?? '',
    data?.range.previous_to ?? '',
    Boolean(data),
  );
  const live = useQuery({
    queryKey: ['admin', 'analytics-live'],
    refetchInterval: 15_000,
    queryFn: async () => {
      const { data: result, error } = await supabase.rpc('admin_analytics_live');
      if (error) throw error;
      return result as unknown as { visitors: number; pages: { path: string; visitors: number }[] };
    },
  });
  const detail = useQuery({
    queryKey: ['admin', 'analytics-page', page, from, to],
    enabled: Boolean(page),
    queryFn: async () => {
      const { data: result, error } = await supabase.rpc('admin_analytics_page', {
        page_path: page ?? '/',
        from_day: from,
        to_day: to,
      });
      if (error) throw error;
      return result as unknown as {
        series: Point[];
        totals: { views: number; visitors: number; engaged_seconds: number };
      };
    },
  });

  const label = (t: string) =>
    data?.range.granularity === 'hour'
      ? new Intl.DateTimeFormat('en-GB', {
          hour: '2-digit',
          minute: '2-digit',
          day: 'numeric',
          month: 'short',
          timeZone: zone,
        }).format(new Date(t))
      : formatDay(t.slice(0, 10));
  const before = new Map((previous.data?.pages ?? []).map((row) => [row.value, row.views]));
  const totals = data?.totals;
  const consent = data?.consent;
  const consentRate = consent?.browsers
    ? Math.round((consent.analytics_accepted / consent.browsers) * 100)
    : null;

  const sheetRows = data
    ? (
        [
          ['Page', data.pages],
          ['Source', data.sources],
          ['Campaign', data.campaigns],
          ['Country', data.countries],
          ['Device', data.devices],
          ['Browser', data.browsers],
          ['Operating system', data.operating_systems],
        ] as const
      ).flatMap(([dimension, rows]) =>
        rows.map((row) => [
          dimension,
          dimension === 'Country' ? countryName(row.value) : row.value,
          row.visitors,
          row.views,
          row.sessions,
          row.bounces,
          row.engaged_seconds,
        ]),
      )
    : [];
  const sheet = {
    name: `Analytics ${from} to ${to}`,
    columns: [
      'Dimension',
      'Value',
      'Visitors',
      'Page views',
      'Visits',
      'Bounces',
      'Engaged seconds',
    ],
    rows: sheetRows,
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Analytics"
        description={
          consentRate !== null
            ? `Based on visitors who accepted analytics (${consentRate}% consent rate).`
            : 'Based on visitors who accepted analytics. Nobody else is counted.'
        }
        actions={
          <Menu
            trigger={(props) => (
              <Button icon={<Download aria-hidden="true" />} disabled={!data} {...props}>
                Export
              </Button>
            )}
            items={[
              {
                label: 'Pages (CSV)',
                onSelect: () =>
                  data &&
                  download(
                    `analytics-pages-${from}-${to}.csv`,
                    toCsv({
                      name: 'Pages',
                      columns: ['Page', 'Visitors', 'Page views', 'Engaged seconds'],
                      rows: data.pages.map((row) => [
                        row.value,
                        row.visitors,
                        row.views,
                        row.engaged_seconds,
                      ]),
                    }),
                  ),
              },
              {
                label: 'Everything (CSV)',
                onSelect: () => void exportSheet(sheet, 'csv', `analytics-${from}-${to}`),
              },
              {
                label: 'Everything (Excel)',
                onSelect: () => void exportSheet(sheet, 'xlsx', `analytics-${from}-${to}`),
              },
            ]}
          />
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Period" className="flex flex-wrap gap-1">
          {[...PRESETS, { id: 'custom', label: 'Custom' }].map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={preset === item.id}
              onClick={() => setPreset(item.id)}
              className={cn(
                'rounded-full border px-3 py-1 text-[0.8125rem]',
                preset === item.id
                  ? 'border-a-accent bg-a-accent-soft text-a-accent-text'
                  : 'border-a-border text-a-muted hover:bg-a-hover',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        {preset === 'custom' ? (
          <>
            <input
              type="date"
              aria-label="From"
              value={custom.from}
              max={custom.to}
              onChange={(event) => setCustom((c) => ({ ...c, from: event.target.value }))}
              className={cn(inputClass, 'h-9 w-auto')}
            />
            <input
              type="date"
              aria-label="To"
              value={custom.to}
              min={custom.from}
              max={today}
              onChange={(event) => setCustom((c) => ({ ...c, to: event.target.value }))}
              className={cn(inputClass, 'h-9 w-auto')}
            />
          </>
        ) : null}
        <span
          className="text-a-muted ml-auto flex items-center gap-1.5 text-[0.8125rem]"
          role="status"
        >
          <Radio aria-hidden="true" className="text-a-success size-4" />
          {formatNumber(live.data?.visitors ?? 0)} on the site now
          {data?.updated_at ? (
            <span className="text-a-faint"> · figures from {timeAgo(data.updated_at)}</span>
          ) : null}
        </span>
      </div>

      {query.isPending ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : query.isError ? (
        <StateMessage
          tone="error"
          title="The analytics could not be loaded"
          description={describeError(query.error)}
          onRetry={() => void query.refetch()}
        />
      ) : data && totals ? (
        <>
          <p className="text-a-faint text-[0.8125rem]">
            {formatDay(data.range.from)} – {formatDay(data.range.to)}, compared with{' '}
            {formatDay(data.range.previous_from)} – {formatDay(data.range.previous_to)}
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Kpi
              label="Visitors"
              value={formatNumber(totals.visitors)}
              delta={<Delta now={totals.visitors} before={data.previous.visitors} />}
              hint="Unique per day"
            />
            <Kpi
              label="Page views"
              value={formatNumber(totals.views)}
              delta={<Delta now={totals.views} before={data.previous.views} />}
            />
            <Kpi
              label="Visits"
              value={formatNumber(totals.sessions)}
              delta={<Delta now={totals.sessions} before={data.previous.sessions} />}
            />
            <Kpi
              label="Bounce rate"
              value={rate(totals.bounces, totals.sessions)}
              delta={
                <Delta
                  now={totals.sessions ? totals.bounces / totals.sessions : 0}
                  before={
                    data.previous.sessions ? data.previous.bounces / data.previous.sessions : 0
                  }
                  invert
                />
              }
              hint="Visits with one page"
            />
            <Kpi
              label="Time per visit"
              value={duration(totals.sessions ? totals.engaged_seconds / totals.sessions : 0)}
              delta={
                <Delta
                  now={totals.sessions ? totals.engaged_seconds / totals.sessions : 0}
                  before={
                    data.previous.sessions
                      ? data.previous.engaged_seconds / data.previous.sessions
                      : 0
                  }
                />
              }
              hint="While the page was on screen"
            />
          </div>

          <Card className="p-4">
            <CardHeader
              title="Over time"
              actions={
                <div role="group" aria-label="Show" className="flex gap-1">
                  {METRICS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={metric === item.id}
                      onClick={() => setMetric(item.id)}
                      className={cn(
                        'rounded px-2 py-0.5 text-[0.8125rem]',
                        metric === item.id ? 'bg-a-hover text-a-text font-medium' : 'text-a-muted',
                      )}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              }
            />
            <AreaChart
              className="mt-3"
              unit={METRICS.find((item) => item.id === metric)?.label.toLowerCase() ?? ''}
              points={data.series.map((point) => ({
                label: label(point.t),
                value: Number(point[metric] ?? 0),
              }))}
            />
          </Card>

          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <Card className="overflow-hidden p-0">
              <div className="px-4 pt-4">
                <h2 className="font-semibold">Pages</h2>
                <p className="text-a-muted text-[0.8125rem]">
                  Change in views against the period before. Choose a page for its own chart.
                </p>
              </div>
              {data.pages.length ? (
                <table className="mt-3 w-full text-sm">
                  <thead className="text-a-muted text-left text-[0.8125rem]">
                    <tr className="border-a-border border-b">
                      <th scope="col" className="px-4 py-2 font-medium">
                        Page
                      </th>
                      <th scope="col" className="px-2 py-2 text-right font-medium">
                        Visitors
                      </th>
                      <th scope="col" className="px-2 py-2 text-right font-medium">
                        Views
                      </th>
                      <th scope="col" className="px-2 py-2 text-right font-medium">
                        Time
                      </th>
                      <th scope="col" className="px-4 py-2 text-right font-medium">
                        Trend
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.pages.slice(0, 25).map((row) => (
                      <tr
                        key={row.value}
                        className="border-a-border hover:bg-a-hover border-b last:border-0"
                      >
                        <td className="max-w-0 truncate px-4 py-2">
                          <button
                            type="button"
                            onClick={() => setPage(row.value)}
                            className="max-w-full truncate text-left hover:underline"
                          >
                            {row.value}
                          </button>
                        </td>
                        <td className="px-2 py-2 text-right tabular-nums">
                          {formatNumber(row.visitors)}
                        </td>
                        <td className="px-2 py-2 text-right tabular-nums">
                          {formatNumber(row.views)}
                        </td>
                        <td className="px-2 py-2 text-right tabular-nums">
                          {duration(row.views ? row.engaged_seconds / row.views : 0)}
                        </td>
                        <td className="px-4 py-2 text-right">
                          {previous.data ? (
                            <Delta now={row.views} before={before.get(row.value) ?? 0} />
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="text-a-muted p-4">No page views in this period.</p>
              )}
            </Card>
            <div className="space-y-4">
              <Card className="p-4">
                <h2 className="font-semibold">Goals</h2>
                <p className="text-a-muted mb-3 text-[0.8125rem]">
                  From a visit to the form, to a sent form.
                </p>
                {(
                  [
                    ['Registration', data.funnel.registration, '/register'],
                    ['Partnership inquiry', data.funnel.inquiry, '/partner-with-us'],
                  ] as const
                ).map(([name, step, path]) => (
                  <div key={name} className="mb-4 last:mb-0">
                    <p className="mb-1.5 font-medium">{name}</p>
                    <ol className="space-y-1">
                      {[
                        ['Visitors', data.funnel.visitors],
                        [`Saw ${path}`, step.page_visitors],
                        ['Sent the form', step.completions],
                      ].map(([text, value], index, all) => (
                        <li key={String(text)} className="flex items-center gap-2 text-sm">
                          <span
                            className="bg-a-accent/80 h-2 rounded-full"
                            style={{
                              width: `${Math.max(4, (Number(value) / Math.max(1, Number(all[0]?.[1] ?? 1))) * 100)}%`,
                              maxWidth: '55%',
                            }}
                          />
                          <span className="tabular-nums">{formatNumber(Number(value))}</span>
                          <span className="text-a-muted">{text}</span>
                          {index ? (
                            <span className="text-a-faint ml-auto text-[0.75rem]">
                              {rate(Number(value), Number(all[index - 1]?.[1] ?? 0))}
                            </span>
                          ) : null}
                        </li>
                      ))}
                    </ol>
                  </div>
                ))}
                {data.funnel.by_source.some((row) => row.registrations || row.inquiries) ? (
                  <table className="mt-2 w-full text-[0.8125rem]">
                    <caption className="text-a-muted mb-1 text-left">By source</caption>
                    <thead className="text-a-muted text-left">
                      <tr>
                        <th scope="col" className="font-medium">
                          Source
                        </th>
                        <th scope="col" className="text-right font-medium">
                          Registrations
                        </th>
                        <th scope="col" className="text-right font-medium">
                          Inquiries
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.funnel.by_source.slice(0, 8).map((row) => (
                        <tr key={row.source}>
                          <td>{row.source || 'Direct'}</td>
                          <td className="text-right tabular-nums">{row.registrations}</td>
                          <td className="text-right tabular-nums">{row.inquiries}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : null}
              </Card>
              <Card className="p-4">
                <h2 className="font-semibold">Cookie choices</h2>
                <p className="text-a-muted text-[0.8125rem]">
                  {consent?.browsers
                    ? `${consentRate}% of the ${formatNumber(consent.browsers)} browsers that chose in this period accepted analytics.`
                    : 'Nobody made a choice in this period.'}
                </p>
                {consent?.decisions ? (
                  <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                    {(
                      [
                        ['Accepted all', consent.accept_all],
                        ['Rejected all', consent.reject_all],
                        ['Chose some', consent.custom],
                        ['Withdrew', consent.withdraw],
                      ] as const
                    ).map(([text, value]) => (
                      <div key={text} className="bg-a-bg rounded-md px-3 py-2">
                        <dt className="text-a-muted text-[0.75rem]">{text}</dt>
                        <dd className="font-semibold tabular-nums">{formatNumber(value)}</dd>
                      </div>
                    ))}
                  </dl>
                ) : null}
              </Card>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Tabbed
              title="Where from"
              tabs={[
                { id: 'sources', label: 'Sources', items: data.sources },
                { id: 'campaigns', label: 'Campaigns', items: data.campaigns },
              ]}
            />
            <Tabbed
              title="Countries"
              tabs={[
                {
                  id: 'countries',
                  label: 'Countries',
                  items: data.countries,
                  name: (value) => (value ? countryName(value) : 'Unknown'),
                },
              ]}
            />
            <Tabbed
              title="Technology"
              tabs={[
                { id: 'devices', label: 'Devices', items: data.devices },
                { id: 'browsers', label: 'Browsers', items: data.browsers },
                { id: 'os', label: 'Systems', items: data.operating_systems },
              ]}
            />
          </div>

          <Card className="p-4">
            <h2 className="font-semibold">On the site now</h2>
            {live.data?.pages.length ? (
              <BarList
                items={live.data.pages.map((row) => ({
                  key: row.path,
                  label: row.path,
                  value: row.visitors,
                }))}
              />
            ) : (
              <p className="text-a-muted mt-1">
                Nobody right now (counted: pages seen in the last 5 minutes).
              </p>
            )}
          </Card>
        </>
      ) : null}

      <Dialog
        open={page !== null}
        onClose={() => setPage(null)}
        title={page ?? ''}
        description={`${formatDay(from)} – ${formatDay(to)}`}
        size="lg"
      >
        {detail.isPending ? (
          <Skeleton className="h-52" />
        ) : detail.data ? (
          <>
            <p className="text-a-muted mb-2 text-sm">
              {formatNumber(detail.data.totals.visitors)} visitors ·{' '}
              {formatNumber(detail.data.totals.views)} views ·{' '}
              {duration(
                detail.data.totals.views
                  ? detail.data.totals.engaged_seconds / detail.data.totals.views
                  : 0,
              )}{' '}
              per view
            </p>
            <AreaChart
              unit="visitors"
              points={detail.data.series.map((point) => ({
                label: label(point.t),
                value: point.visitors,
              }))}
            />
          </>
        ) : (
          <StateMessage tone="error" title="This page’s figures could not be loaded" />
        )}
      </Dialog>
    </div>
  );
}
