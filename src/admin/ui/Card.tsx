import type { ReactNode } from 'react';
import { Helmet } from 'react-helmet-async';
import { cn } from '@/lib/cn';

/** A panel on the admin background. */
export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <section
      className={cn(
        'border-a-border bg-a-surface shadow-a-card rounded-xl border',
        'motion-safe:animate-[admin-fade-in_200ms_ease-out]',
        className,
      )}
    >
      {children}
    </section>
  );
}

interface CardHeaderProps {
  title: ReactNode;
  /** A short line under the title. */
  description?: ReactNode;
  /** Controls on the right (a filter, a link…). */
  actions?: ReactNode;
  className?: string;
}

export function CardHeader({ title, description, actions, className }: CardHeaderProps) {
  return (
    <div className={cn('flex items-start justify-between gap-3 px-4 pt-4 sm:px-5', className)}>
      <div className="min-w-0">
        <h2 className="text-a-text text-sm font-semibold">{title}</h2>
        {description ? <p className="text-a-muted mt-0.5 text-[0.8125rem]">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </div>
  );
}

/** The heading row of a screen: title, a short description and the screen's main actions. */
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-3">
      {/* The browser tab says which screen this is. */}
      {typeof title === 'string' ? (
        <Helmet>
          <title>{title}</title>
        </Helmet>
      ) : null}
      <div className="min-w-0">
        <h1 className="text-a-text text-xl font-semibold tracking-tight">{title}</h1>
        {description ? <p className="text-a-muted mt-1">{description}</p> : null}
      </div>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </header>
  );
}
