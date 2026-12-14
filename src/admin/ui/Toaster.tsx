import { CircleAlert, CircleCheck, Info, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { useStore } from '../lib/store';
import { toast, toastStore, type Toast } from './toast';

const icons = { success: CircleCheck, error: CircleAlert, info: Info } as const;

function ToastItem({ item }: { item: Toast }) {
  const [paused, setPaused] = useState(false);
  const remaining = useRef(item.duration);
  const Icon = icons[item.tone];

  // Counts down while visible, and waits while hovered or focused.
  useEffect(() => {
    if (paused) return;
    const started = Date.now();
    const timer = window.setTimeout(() => toast.dismiss(item.id), remaining.current);
    return () => {
      window.clearTimeout(timer);
      remaining.current -= Date.now() - started;
    };
  }, [paused, item.id]);

  return (
    <li
      role={item.tone === 'error' ? 'alert' : 'status'}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="border-a-border bg-a-surface shadow-a-pop pointer-events-auto flex w-full items-start gap-3 rounded-lg border p-3 motion-safe:animate-[admin-fade-in_150ms_ease-out]"
    >
      <Icon
        aria-hidden="true"
        className={cn(
          'mt-0.5 size-[18px] shrink-0',
          item.tone === 'success' && 'text-a-success',
          item.tone === 'error' && 'text-a-danger',
          item.tone === 'info' && 'text-a-accent-text',
        )}
      />
      <div className="min-w-0 flex-1">
        <p className="text-a-text font-medium">{item.title}</p>
        {item.description ? (
          <p className="text-a-muted mt-0.5 text-[0.8125rem]">{item.description}</p>
        ) : null}
      </div>
      {item.action ? (
        <button
          type="button"
          onClick={() => {
            item.action?.onClick();
            toast.dismiss(item.id);
          }}
          className="text-a-accent-text hover:bg-a-hover shrink-0 rounded px-1.5 py-0.5 font-semibold"
        >
          {item.action.label}
        </button>
      ) : null}
      <button
        type="button"
        aria-label="Dismiss"
        onClick={() => toast.dismiss(item.id)}
        className="text-a-faint hover:bg-a-hover hover:text-a-text -m-1 shrink-0 rounded p-1"
      >
        <X aria-hidden="true" className="size-4" />
      </button>
    </li>
  );
}

/** Where toasts appear: bottom right, above everything. */
export function Toaster() {
  const items = useStore(toastStore);
  return (
    <ol
      aria-label="Notifications"
      className="pointer-events-none fixed right-3 bottom-3 left-3 z-[70] flex flex-col items-end gap-2 sm:left-auto sm:w-96"
    >
      {items.map((item) => (
        <ToastItem key={item.id} item={item} />
      ))}
    </ol>
  );
}
