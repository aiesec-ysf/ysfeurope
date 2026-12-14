import { Check } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface MenuItem {
  label: string;
  icon?: ReactNode;
  onSelect: () => void;
  tone?: 'default' | 'danger';
  /** For a choice among options (the theme): marks the current one. */
  checked?: boolean;
}

interface MenuProps {
  /** Renders the button that opens the menu; spread `props` on it. */
  trigger: (props: {
    'aria-haspopup': 'menu';
    'aria-expanded': boolean;
    'aria-controls': string;
    onClick: () => void;
    onKeyDown: (event: React.KeyboardEvent) => void;
  }) => ReactNode;
  /** Text above the items, e.g. who is signed in. */
  header?: ReactNode;
  items: MenuItem[];
  align?: 'start' | 'end';
}

/**
 * A dropdown menu: arrow keys move between items, Esc and a click outside close it, and focus
 * goes back to the button.
 */
export function Menu({ trigger, header, items, align = 'end' }: MenuProps) {
  const [open, setOpen] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const menuId = useId();

  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) wrapper.current?.querySelector<HTMLElement>('[aria-haspopup]')?.focus();
  };

  useEffect(() => {
    if (!open) return;
    list.current?.querySelector<HTMLElement>('[role^="menuitem"]')?.focus();
    const onPointer = (event: PointerEvent) => {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    return () => document.removeEventListener('pointerdown', onPointer);
  }, [open]);

  const onMenuKey = (event: React.KeyboardEvent) => {
    const entries = [...(list.current?.querySelectorAll<HTMLElement>('[role^="menuitem"]') ?? [])];
    const index = entries.indexOf(document.activeElement as HTMLElement);
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      entries[(index + step + entries.length) % entries.length]?.focus();
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      entries[event.key === 'Home' ? 0 : entries.length - 1]?.focus();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      close();
    } else if (event.key === 'Tab') {
      setOpen(false);
    }
  };

  return (
    <div ref={wrapper} className="relative">
      {trigger({
        'aria-haspopup': 'menu',
        'aria-expanded': open,
        'aria-controls': menuId,
        onClick: () => setOpen((value) => !value),
        onKeyDown: (event) => {
          if (event.key === 'ArrowDown') {
            event.preventDefault();
            setOpen(true);
          }
        },
      })}
      {open ? (
        <div
          ref={list}
          id={menuId}
          role="menu"
          tabIndex={-1}
          onKeyDown={onMenuKey}
          className={cn(
            'border-a-border bg-a-surface shadow-a-pop absolute top-full z-50 mt-1.5 min-w-56 rounded-lg border p-1 motion-safe:animate-[admin-fade-in_120ms_ease-out]',
            align === 'end' ? 'right-0' : 'left-0',
          )}
        >
          {header ? (
            <div className="border-a-border border-b px-2.5 pt-1.5 pb-2.5">{header}</div>
          ) : null}
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role={item.checked === undefined ? 'menuitem' : 'menuitemradio'}
              aria-checked={item.checked}
              tabIndex={-1}
              onClick={() => {
                // Back to the button, so keyboard users keep their place (a dialog the item
                // opens takes the focus from there).
                close();
                item.onSelect();
              }}
              className={cn(
                'hover:bg-a-hover focus:bg-a-hover flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left outline-none [&_svg]:size-4 [&_svg]:shrink-0',
                item.tone === 'danger' ? 'text-a-danger' : 'text-a-text',
              )}
            >
              {item.icon}
              <span className="flex-1">{item.label}</span>
              {item.checked ? <Check aria-hidden="true" className="text-a-accent-text" /> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
