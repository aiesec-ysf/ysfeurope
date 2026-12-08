import { useT } from '@/features/content/useT';
import { cn } from '@/lib/cn';
import type { CookieItem } from '@/lib/types';

interface CookieItemListProps {
  items: CookieItem[];
  className?: string;
  /** Follows the visitor's light or dark theme, like the settings panel (the page is light). */
  themed?: boolean;
}

/** What one category stores: name, purpose, provider, kind of storage and how long. */
export function CookieItemList({ items, className, themed = false }: CookieItemListProps) {
  const t = useT();
  const label = cn('text-muted', themed && 'dark:text-white/70');
  return (
    <ul className={cn('mt-2 grid gap-2', className)}>
      {items.map((item) => (
        <li
          key={item.id}
          className={cn('rounded-lg bg-surface-alt p-3 text-sm', themed && 'dark:bg-white/10')}
        >
          <p className="font-mono text-[0.8125rem] font-semibold [overflow-wrap:anywhere]">
            {item.name}
          </p>
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
            <dt className={label}>{t('cookies.item.purpose')}</dt>
            <dd>{item.purpose}</dd>
            <dt className={label}>{t('cookies.item.provider')}</dt>
            <dd>{item.provider}</dd>
            <dt className={label}>{t('cookies.item.type')}</dt>
            <dd>{t(`cookies.storage.${item.storage}`)}</dd>
            <dt className={label}>{t('cookies.item.duration')}</dt>
            <dd>{item.duration}</dd>
          </dl>
        </li>
      ))}
    </ul>
  );
}
