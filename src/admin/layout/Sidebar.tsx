import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { NavLink } from 'react-router';
import { cn } from '@/lib/cn';
import { formatNumber } from '../lib/format';
import { setPrefs } from '../lib/prefs';
import { AdminLogo } from '../ui/AdminLogo';
import { Kbd } from '../ui/Kbd';
import { NAV, type NavItem } from './nav';

interface NavListProps {
  collapsed?: boolean;
  /** Counts shown next to items, by path (e.g. unread inquiries). */
  badges?: Partial<Record<string, number>>;
  onNavigate?: () => void;
}

function NavEntry({
  item,
  collapsed,
  badge,
  onNavigate,
}: {
  item: NavItem;
  collapsed: boolean;
  badge?: number;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;
  return (
    <li>
      <NavLink
        to={item.to}
        end={item.to === '/admin'}
        onClick={onNavigate}
        title={collapsed ? item.label : undefined}
        aria-label={collapsed ? item.label : undefined}
        className={({ isActive }) =>
          cn(
            'group relative flex h-9 items-center gap-3 rounded-md px-2.5 font-medium transition-colors duration-150',
            isActive
              ? 'bg-a-hover text-a-text before:bg-a-accent before:absolute before:top-2 before:bottom-2 before:-left-2 before:w-[3px] before:rounded-full'
              : 'text-a-muted hover:bg-a-hover hover:text-a-text',
            collapsed && 'justify-center px-0',
          )
        }
      >
        <Icon aria-hidden="true" className="size-[18px] shrink-0" />
        {collapsed ? null : <span className="min-w-0 flex-1 truncate">{item.label}</span>}
        {badge ? (
          <span
            className={cn(
              'bg-a-accent rounded-full px-1.5 text-[0.6875rem] leading-5 font-semibold text-white tabular-nums',
              collapsed && 'absolute top-0.5 right-1',
            )}
          >
            {formatNumber(badge)}
            <span className="sr-only"> new</span>
          </span>
        ) : null}
      </NavLink>
    </li>
  );
}

/** The admin's sections, grouped. Shared by the sidebar and the phone menu. */
export function NavList({ collapsed = false, badges = {}, onNavigate }: NavListProps) {
  return (
    <nav aria-label="Admin">
      {NAV.map((group) => (
        <div key={group.label} className="mt-5 first:mt-0">
          {collapsed ? (
            <div aria-hidden="true" className="bg-a-border mx-auto mb-2 h-px w-6" />
          ) : (
            <h2 className="text-a-faint mb-1.5 px-2.5 text-[0.6875rem] font-semibold tracking-wider uppercase">
              {group.label}
            </h2>
          )}
          <ul className="space-y-0.5">
            {group.items.map((item) => (
              <NavEntry
                key={item.to}
                item={item}
                collapsed={collapsed}
                badge={badges[item.to]}
                onNavigate={onNavigate}
              />
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/** The sidebar on large screens; it folds to icons and remembers that. */
export function Sidebar({
  collapsed,
  badges,
}: {
  collapsed: boolean;
  badges?: Partial<Record<string, number>>;
}) {
  return (
    <aside
      className={cn(
        'border-a-border bg-a-surface sticky top-0 hidden h-svh shrink-0 flex-col border-r transition-[width] duration-200 lg:flex',
        collapsed ? 'w-16' : 'w-60',
      )}
    >
      <div className={cn('flex h-14 shrink-0 items-center', collapsed ? 'justify-center' : 'px-4')}>
        {collapsed ? (
          <span className="flex size-8 items-center justify-center overflow-hidden">
            <AdminLogo className="h-8 max-w-none object-cover object-left" alt="YouthSpeak admin" />
          </span>
        ) : (
          <AdminLogo className="h-8" alt="YouthSpeak admin" />
        )}
      </div>
      <div
        className={cn(
          'min-h-0 flex-1 [scrollbar-width:thin] overflow-y-auto py-3',
          collapsed ? 'px-2' : 'px-3',
        )}
      >
        <NavList collapsed={collapsed} badges={badges} />
      </div>
      <div className={cn('border-a-border border-t p-2', collapsed && 'flex justify-center')}>
        <button
          type="button"
          onClick={() => setPrefs({ sidebarCollapsed: !collapsed })}
          aria-label={collapsed ? 'Expand the sidebar' : 'Collapse the sidebar'}
          title={collapsed ? 'Expand the sidebar ([)' : undefined}
          className={cn(
            'text-a-muted hover:bg-a-hover hover:text-a-text flex h-9 items-center gap-3 rounded-md px-2.5',
            collapsed ? 'justify-center' : 'w-full',
          )}
        >
          {collapsed ? (
            <PanelLeftOpen aria-hidden="true" className="size-[18px]" />
          ) : (
            <>
              <PanelLeftClose aria-hidden="true" className="size-[18px]" />
              <span className="flex-1 text-left">Collapse</span>
              <Kbd>[</Kbd>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
