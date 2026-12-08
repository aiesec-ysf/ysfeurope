import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { cn } from '@/lib/cn';
import { Skeleton } from '../ui/Skeleton';

interface KpiProps {
  label: string;
  value: ReactNode;
  /** A line under the number (context, a comparison). */
  hint?: ReactNode;
  loading?: boolean;
  /** Makes the whole card a link to the screen behind the number. */
  to?: string;
  /** A small element next to the label (a live dot…). */
  adornment?: ReactNode;
  children?: ReactNode;
}

/** One headline number. */
export function Kpi({ label, value, hint, loading, to, adornment, children }: KpiProps) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="text-a-muted text-[0.8125rem] font-medium">{label}</span>
        {adornment}
      </div>
      {loading ? (
        <>
          <Skeleton className="mt-3 h-7 w-16" />
          <Skeleton className="mt-2 h-3.5 w-24" />
        </>
      ) : (
        <>
          <p className="text-a-text mt-2 text-2xl font-semibold tracking-tight tabular-nums">
            {value}
          </p>
          {hint ? <p className="text-a-muted mt-1 text-[0.8125rem]">{hint}</p> : null}
          {children}
        </>
      )}
    </>
  );
  const className = cn(
    'border-a-border bg-a-surface shadow-a-card block rounded-xl border p-4',
    to && 'hover:border-a-faint transition-colors duration-150',
  );
  return to ? (
    <Link to={to} className={className}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}
