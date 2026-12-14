import { useMemo, useState } from 'react';
import { cn } from '@/lib/cn';
import { useStaff } from '../auth/context';
import { AreaChart } from '../charts/AreaChart';
import { BarList, type BarItem } from '../charts/BarList';
import { useLiveStatus } from '../data/realtime';
import { useRegistrationToggle } from '../data/settings';
import { describeError } from '../lib/errors';
import {
  addDays,
  countryName,
  formatDay,
  formatNumber,
  formatPercent,
  humanize,
} from '../lib/format';
import { Card, CardHeader, PageHeader } from '../ui/Card';
import { Skeleton } from '../ui/Skeleton';
import { StateMessage } from '../ui/StateMessage';
import { Switch } from '../ui/Switch';
import { ActivityFeed } from './ActivityFeed';
import { Kpi } from './Kpi';
import {
  useAnalyticsHeadline,
  useRegistrationStats,
  useUnreadInquiries,
  type BreakdownField,
  type RegistrationStats,
  type RegistrationStatus,
} from './queries';

const STATUSES: { value: RegistrationStatus; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'waitlisted', label: 'Waitlist' },
  { value: 'checked_in', label: 'Checked in' },
  { value: 'rejected', label: 'Rejected' },
];

const PARTICIPATION: Record<string, string> = {
  alone: 'Alone',
  group: 'Group of 2–4',
  team: 'Full team of 5',
};

const BREAKDOWNS: { field: BreakdownField; title: string; label: (value: string) => string }[] = [
  { field: 'countries', title: 'Countries', label: countryName },
  { field: 'occupations', title: 'Occupation', label: humanize },
  {
    field: 'participation',
    title: 'How they join',
    label: (value) => PARTICIPATION[value] ?? value,
  },
  { field: 'heard_from', title: 'How they heard of us', label: (value) => value },
  { field: 'organisations', title: 'Universities and organisations', label: (value) => value },
];

type Range = 30 | 90 | 'all';

function greeting(name: string): string {
  const hour = new Date().getHours();
  const part = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  return name ? `${part}, ${name}.` : `${part}.`;
}

/** Registrations per day over the range, with the days without any filled in. */
function dailySeries(stats: RegistrationStats, range: Range) {
  const counts = new Map(stats.per_day.map((entry) => [entry.day, entry.count]));
  const first = stats.per_day[0]?.day;
  const start =
    range === 'all'
      ? first && first < addDays(stats.today_date, -29)
        ? first
        : addDays(stats.today_date, -29)
      : addDays(stats.today_date, -(range - 1));
  const points = [];
  for (let day = start; day <= stats.today_date; day = addDays(day, 1)) {
    points.push({ label: formatDay(day), value: counts.get(day) ?? 0 });
  }
  return points;
}

function LiveBadge() {
  const status = useLiveStatus();
  const live = status === 'live';
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-[0.75rem] font-medium',
        live ? 'border-a-success/30 text-a-success' : 'border-a-border text-a-muted',
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'size-2 rounded-full',
          live
            ? 'bg-a-success motion-safe:animate-[admin-pulse_2s_ease-in-out_infinite]'
            : 'bg-a-faint',
        )}
      />
      {live ? 'Live' : status === 'reconnecting' ? 'Reconnecting…' : 'Connecting…'}
    </span>
  );
}

/** The first screen: today's numbers, registrations over time, who registers, and what changed. */
export default function DashboardPage() {
  const { profile, isAdmin } = useStaff();
  const stats = useRegistrationStats();
  const headline = useAnalyticsHeadline();
  const unread = useUnreadInquiries();
  const registration = useRegistrationToggle();
  const [range, setRange] = useState<Range>(30);

  const firstName = profile.full_name.split(' ')[0] ?? '';
  const points = useMemo(
    () => (stats.data ? dailySeries(stats.data, range) : []),
    [stats.data, range],
  );
  const s = stats.data;
  const capacityShare = s?.capacity ? Math.min(s.places_taken / s.capacity, 1) : 0;

  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" description={greeting(firstName)} actions={<LiveBadge />} />

      {stats.isError ? (
        <Card>
          <StateMessage
            tone="error"
            title="The registration numbers could not load"
            description={describeError(stats.error)}
            onRetry={() => void stats.refetch()}
          />
        </Card>
      ) : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <Kpi
          label="Registrations"
          loading={stats.isPending}
          value={formatNumber(s?.total ?? 0)}
          hint={`${formatNumber(s?.today ?? 0)} today`}
          to="/admin/registrations"
        />
        <Kpi
          label="Last 7 days"
          loading={stats.isPending}
          value={formatNumber(s?.last_7_days ?? 0)}
          hint="new registrations"
        />
        <Kpi
          label="Places taken"
          loading={stats.isPending}
          value={
            s?.capacity
              ? `${formatNumber(s.places_taken)} / ${formatNumber(s.capacity)}`
              : formatNumber(s?.places_taken ?? 0)
          }
          hint={
            s?.capacity
              ? `${formatPercent(s.places_taken, s.capacity)} of the capacity`
              : 'No capacity set'
          }
        >
          {s?.capacity ? (
            <div
              className="bg-a-hover mt-2.5 h-1.5 overflow-hidden rounded-full"
              role="progressbar"
              aria-label="Places taken"
              aria-valuemin={0}
              aria-valuemax={s.capacity}
              aria-valuenow={s.places_taken}
            >
              <div
                className={cn(
                  'h-full rounded-full',
                  capacityShare >= 1 ? 'bg-a-warning' : 'bg-a-accent',
                )}
                style={{ width: `${capacityShare * 100}%` }}
              />
            </div>
          ) : null}
        </Kpi>
        <Kpi
          label="Unread inquiries"
          loading={unread.isPending}
          value={formatNumber(unread.data ?? 0)}
          hint="partnership inquiries"
          to="/admin/inquiries"
        />
        <Kpi
          label="Visitors today"
          loading={headline.isPending}
          value={headline.isError ? '–' : formatNumber(headline.data?.today.visitors ?? 0)}
          hint={
            headline.isError
              ? 'Could not load'
              : `${formatNumber(headline.data?.last_7_days.visitors ?? 0)} in 7 days`
          }
          to="/admin/analytics"
        />
        <Kpi
          label="Live now"
          loading={headline.isPending}
          value={headline.isError ? '–' : formatNumber(headline.data?.live ?? 0)}
          hint="active in the last 5 minutes"
          adornment={
            headline.data?.live ? (
              <span
                aria-hidden="true"
                className="bg-a-success size-2 rounded-full motion-safe:animate-[admin-pulse_2s_ease-in-out_infinite]"
              />
            ) : null
          }
        />
        <div className="border-a-border bg-a-surface shadow-a-card col-span-2 rounded-xl border p-4">
          {registration.isLoading || !registration.state ? (
            <>
              <Skeleton className="h-4 w-40" />
              <Skeleton className="mt-3 h-3.5 w-64" />
            </>
          ) : (
            <Switch
              label="Registration open"
              description={
                registration.state.registration_open
                  ? 'People can register on the site.'
                  : 'The site shows the closed message instead of the form.'
              }
              checked={registration.state.registration_open}
              onChange={registration.set}
              disabled={!isAdmin || registration.pending}
              disabledReason={isAdmin ? undefined : 'Only admins can open or close registration.'}
            />
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Registrations over time"
            description="New registrations per day."
            actions={
              <div role="group" aria-label="Period" className="bg-a-hover flex rounded-md p-0.5">
                {([30, 90, 'all'] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={range === value}
                    onClick={() => setRange(value)}
                    className={cn(
                      'h-7 rounded px-2.5 text-[0.75rem] font-medium transition-colors',
                      range === value
                        ? 'bg-a-surface text-a-text shadow-a-card'
                        : 'text-a-muted hover:text-a-text',
                    )}
                  >
                    {value === 'all' ? 'All' : `${value} days`}
                  </button>
                ))}
              </div>
            }
          />
          <div className="px-4 pt-5 pb-4 sm:px-5">
            {stats.isPending ? (
              <Skeleton className="h-[200px]" />
            ) : stats.isError ? null : (
              <AreaChart points={points} unit="registrations" />
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="By status" description="Where each registration stands." />
          <div className="px-2 pt-3 pb-3 sm:px-3">
            {stats.isPending ? (
              <div className="space-y-2 px-2">
                {STATUSES.map((status) => (
                  <Skeleton key={status.value} className="h-7" />
                ))}
              </div>
            ) : (
              <BarList
                items={STATUSES.map((status) => ({
                  key: status.value,
                  label: status.label,
                  value: s?.by_status[status.value] ?? 0,
                })).filter((item) => item.value > 0)}
                total={s?.total}
                empty="No registrations yet."
              />
            )}
          </div>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {BREAKDOWNS.map((breakdown) => {
          const items: BarItem[] = (s?.breakdowns[breakdown.field] ?? []).map((entry) => ({
            key: entry.value,
            label: breakdown.label(entry.value),
            value: entry.count,
          }));
          return (
            <Card key={breakdown.field}>
              <CardHeader title={breakdown.title} />
              <div className="px-2 pt-3 pb-3 sm:px-3">
                {stats.isPending ? (
                  <div className="space-y-2 px-2">
                    {[0, 1, 2].map((index) => (
                      <Skeleton key={index} className="h-7" />
                    ))}
                  </div>
                ) : (
                  <BarList items={items} total={s?.total} empty="No answers yet." />
                )}
              </div>
            </Card>
          );
        })}
        <div className="md:col-span-2 xl:col-span-3">
          <ActivityFeed />
        </div>
      </div>
    </div>
  );
}
