import { formatNumber, formatPercent } from '../lib/format';

export interface BarItem {
  key: string;
  label: string;
  value: number;
}

interface BarListProps {
  items: BarItem[];
  /** For the share shown on the right; defaults to the sum of the items. */
  total?: number;
  /** Shown when there are no items. */
  empty?: string;
}

/** A ranked list with proportional bars, like "Top countries". */
export function BarList({ items, total, empty = 'Nothing yet.' }: BarListProps) {
  if (items.length === 0) return <p className="text-a-muted py-6 text-center">{empty}</p>;
  const max = Math.max(...items.map((item) => item.value), 1);
  const sum = total ?? items.reduce((acc, item) => acc + item.value, 0);
  return (
    <ul className="space-y-1">
      {items.map((item) => (
        <li key={item.key} className="relative flex h-8 items-center gap-3 px-2.5">
          <span
            aria-hidden="true"
            className="bg-a-accent-soft absolute inset-y-0 left-0 rounded-md"
            style={{ width: `${Math.max((item.value / max) * 100, 2)}%` }}
          />
          <span className="relative min-w-0 flex-1 truncate" title={item.label}>
            {item.label}
          </span>
          <span className="relative font-medium tabular-nums">{formatNumber(item.value)}</span>
          <span className="text-a-faint relative w-10 text-right text-[0.8125rem] tabular-nums">
            {formatPercent(item.value, sum)}
          </span>
        </li>
      ))}
    </ul>
  );
}
