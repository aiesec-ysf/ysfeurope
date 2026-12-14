import { createStore } from '../lib/store';

export type ToastTone = 'success' | 'error' | 'info';

export interface Toast {
  id: number;
  tone: ToastTone;
  title: string;
  description?: string;
  /** A button in the toast, e.g. Undo. */
  action?: { label: string; onClick: () => void };
  /** Milliseconds before it goes; errors stay longer. */
  duration: number;
  /**
   * Runs once when the toast goes, however it goes: timed out, closed, its button used, or
   * pushed out by newer toasts. E.g. what Undo could still bring back is cleaned up then.
   */
  onClose?: () => void;
}

type Options = Partial<Pick<Toast, 'description' | 'action' | 'duration' | 'onClose'>>;

export const toastStore = createStore<Toast[]>([]);
let nextId = 1;

function show(tone: ToastTone, title: string, options: Options = {}): number {
  const id = nextId++;
  const duration = options.duration ?? (tone === 'error' ? 8000 : options.action ? 7000 : 4000);
  // At most five at once: the oldest goes first.
  const current = toastStore.get();
  toastStore.set([...current.slice(-4), { id, tone, title, ...options, duration }]);
  for (const gone of current.slice(0, -4)) gone.onClose?.();
  return id;
}

/** Confirmations and errors for every action: nothing in the admin fails silently. */
export const toast = {
  success: (title: string, options?: Options) => show('success', title, options),
  error: (title: string, options?: Options) => show('error', title, options),
  info: (title: string, options?: Options) => show('info', title, options),
  dismiss(id: number) {
    const gone = toastStore.get().find((item) => item.id === id);
    if (!gone) return;
    toastStore.set(toastStore.get().filter((item) => item.id !== id));
    gone.onClose?.();
  },
};
