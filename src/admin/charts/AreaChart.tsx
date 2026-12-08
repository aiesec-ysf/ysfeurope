import { useId, useState } from 'react';
import { cn } from '@/lib/cn';
import { formatNumber } from '../lib/format';

export interface ChartPoint {
  /** What the x axis shows for this point (e.g. "4 Dec"). */
  label: string;
  value: number;
}

interface AreaChartProps {
  points: ChartPoint[];
  /** What a value counts, for the tooltip and screen readers: "registrations". */
  unit: string;
  height?: number;
  className?: string;
}

const WIDTH = 1000;

/** The smallest "nice" number (1, 2 or 5 × 10ⁿ) at or above `value`. */
function niceCeiling(value: number): number {
  if (value <= 4) return 4;
  const power = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 2.5, 5, 10].find((factor) => factor * power >= value) ?? 10;
  return step * power;
}

/**
 * A calm area chart: one series, a hover or keyboard tooltip, three grid lines. Drawn in SVG,
 * so the admin needs no chart library. Focus it and use the arrow keys to read each point.
 */
export function AreaChart({ points, unit, height = 200, className }: AreaChartProps) {
  const [active, setActive] = useState<number | null>(null);
  const gradientId = useId();
  const count = points.length;
  const max = niceCeiling(Math.max(0, ...points.map((point) => point.value)));
  const total = points.reduce((sum, point) => sum + point.value, 0);

  const x = (index: number) => (count <= 1 ? WIDTH / 2 : (index / (count - 1)) * WIDTH);
  const y = (value: number) => height - (value / max) * (height - 8) - 1;
  const line = points
    .map((point, index) => `${index ? 'L' : 'M'}${x(index)},${y(point.value)}`)
    .join('');
  const area = count ? `${line}L${x(count - 1)},${height}L${x(0)},${height}Z` : '';

  const pick = (clientX: number, element: HTMLElement) => {
    const box = element.getBoundingClientRect();
    const ratio = Math.min(Math.max((clientX - box.left) / box.width, 0), 1);
    setActive(count <= 1 ? 0 : Math.round(ratio * (count - 1)));
  };

  const current = active === null ? null : points[active];
  const summary = `${formatNumber(total)} ${unit} from ${points[0]?.label ?? ''} to ${points[count - 1]?.label ?? ''}`;

  return (
    <div className={cn('relative', className)}>
      <div className="flex">
        <div
          aria-hidden="true"
          className="text-a-faint flex w-9 shrink-0 flex-col justify-between pr-2 text-right text-[0.6875rem] tabular-nums"
          style={{ height }}
        >
          <span>{formatNumber(max)}</span>
          <span>{formatNumber(max / 2)}</span>
          <span>0</span>
        </div>
        {/* A slider over the points: arrow keys move between days and say each value. */}
        <div
          role="slider"
          aria-label={`Chart: ${summary}`}
          aria-valuemin={0}
          aria-valuemax={Math.max(count - 1, 0)}
          aria-valuenow={active ?? Math.max(count - 1, 0)}
          aria-valuetext={
            current
              ? `${current.label}: ${formatNumber(current.value)} ${unit}`
              : 'Use the arrow keys to read each point'
          }
          tabIndex={0}
          onPointerMove={(event) => pick(event.clientX, event.currentTarget)}
          onPointerLeave={() => setActive(null)}
          onBlur={() => setActive(null)}
          onKeyDown={(event) => {
            if (event.key === 'Home' || event.key === 'End') {
              event.preventDefault();
              setActive(event.key === 'Home' ? 0 : count - 1);
              return;
            }
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
            event.preventDefault();
            const step = event.key === 'ArrowRight' ? 1 : -1;
            setActive((value) =>
              Math.min(Math.max((value ?? (step > 0 ? -1 : count)) + step, 0), count - 1),
            );
          }}
          className="focus-visible:ring-a-accent focus-visible:ring-offset-a-surface relative min-w-0 flex-1 rounded outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
          style={{ height }}
        >
          <svg
            aria-hidden="true"
            viewBox={`0 0 ${WIDTH} ${height}`}
            preserveAspectRatio="none"
            className="absolute inset-0 size-full overflow-visible"
          >
            <defs>
              <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="var(--a-accent)" stopOpacity="0.28" />
                <stop offset="100%" stopColor="var(--a-accent)" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            {[0, 0.5, 1].map((fraction) => (
              <line
                key={fraction}
                x1="0"
                x2={WIDTH}
                y1={y(max * fraction)}
                y2={y(max * fraction)}
                stroke="var(--a-border)"
                strokeDasharray={fraction === 0 ? undefined : '4 4'}
                vectorEffect="non-scaling-stroke"
              />
            ))}
            {count ? (
              <>
                <path d={area} fill={`url(#${gradientId})`} />
                <path
                  d={line}
                  fill="none"
                  stroke="var(--a-accent)"
                  strokeWidth="2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
              </>
            ) : null}
          </svg>

          {current && active !== null ? (
            <>
              <span
                aria-hidden="true"
                className="bg-a-border pointer-events-none absolute top-0 bottom-0 w-px"
                style={{ left: `${(x(active) / WIDTH) * 100}%` }}
              />
              <span
                aria-hidden="true"
                className="border-a-surface bg-a-accent pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2"
                style={{ left: `${(x(active) / WIDTH) * 100}%`, top: y(current.value) }}
              />
              <span
                className={cn(
                  'border-a-border bg-a-surface shadow-a-pop pointer-events-none absolute -top-2 z-10 -translate-y-full rounded-md border px-2.5 py-1.5 whitespace-nowrap',
                  x(active) / WIDTH > 0.7
                    ? '-translate-x-full'
                    : x(active) / WIDTH > 0.3
                      ? '-translate-x-1/2'
                      : '',
                )}
                style={{ left: `${(x(active) / WIDTH) * 100}%` }}
              >
                <span className="text-a-muted block text-[0.75rem]">{current.label}</span>
                <span className="block font-semibold tabular-nums">
                  {formatNumber(current.value)} {unit}
                </span>
              </span>
            </>
          ) : null}
        </div>
      </div>
      <div
        aria-hidden="true"
        className="text-a-faint mt-2 ml-9 flex justify-between text-[0.6875rem] tabular-nums"
      >
        <span>{points[0]?.label}</span>
        {count > 2 ? <span>{points[Math.floor((count - 1) / 2)]?.label}</span> : null}
        <span>{points[count - 1]?.label}</span>
      </div>
    </div>
  );
}
