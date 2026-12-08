import { useId, useSyncExternalStore } from 'react';
import { useT } from '@/features/content/useT';
import { cn } from '@/lib/cn';

// A shared one-second clock. The server snapshot is null, so prerendered HTML and the first
// client render match (placeholders), and the real numbers appear right after hydration.
const subscribe = (onTick: () => void) => {
  const id = window.setInterval(onTick, 1000);
  return () => window.clearInterval(id);
};
const getSnapshot = () => Math.floor(Date.now() / 1000);
const getServerSnapshot = () => null;

interface CountdownProps {
  startsAt: string | null;
  endsAt: string | null;
  className?: string;
}

/**
 * "The forum starts in" + days / hours / minutes / seconds, as four equal tiles that fill
 * the width they are given. Fixed-width digits: no layout shift while it ticks.
 */
export function Countdown({ startsAt, endsAt, className }: CountdownProps) {
  const t = useT();
  const labelId = useId();
  const now = useSyncExternalStore<number | null>(subscribe, getSnapshot, getServerSnapshot);
  if (!startsAt) return null;

  const start = Math.floor(new Date(startsAt).getTime() / 1000);
  const end = endsAt ? Math.floor(new Date(endsAt).getTime() / 1000) : start;

  if (now !== null && now >= end) return null;
  if (now !== null && now >= start) {
    return (
      <p
        className={cn(
          'inline-flex items-center gap-2 self-start rounded-full bg-white/15 px-4 py-2 font-semibold',
          className,
        )}
      >
        <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-primary-light" />
        {t('countdown.happening_now')}
      </p>
    );
  }

  const remaining = now === null ? null : start - now;
  const units = [
    {
      label: t('countdown.days'),
      value: remaining === null ? null : Math.floor(remaining / 86400),
    },
    {
      label: t('countdown.hours'),
      value: remaining === null ? null : Math.floor((remaining % 86400) / 3600),
    },
    {
      label: t('countdown.minutes'),
      value: remaining === null ? null : Math.floor((remaining % 3600) / 60),
    },
    { label: t('countdown.seconds'), value: remaining === null ? null : remaining % 60 },
  ];

  return (
    <div className={className}>
      <p id={labelId} className="text-eyebrow text-white/85 uppercase">
        {t('countdown.label')}
      </p>
      <div role="timer" aria-labelledby={labelId} className="mt-3 grid grid-cols-4 gap-2">
        {units.map((unit) => (
          <div
            key={unit.label}
            className="rounded-btn border border-white/20 bg-white/10 px-1 py-3 text-center backdrop-blur-sm"
          >
            <span className="block text-2xl leading-none font-semibold tabular-nums sm:text-[1.75rem]">
              {unit.value === null ? '--' : String(unit.value).padStart(2, '0')}
            </span>
            <span className="mt-1.5 block text-[0.6875rem] font-medium tracking-[0.1em] text-white/80 uppercase">
              {unit.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
