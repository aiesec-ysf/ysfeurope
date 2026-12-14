import { createStore } from '../lib/store';

export interface ConfirmOptions {
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  /** For what can't be undone: the person types this word first. */
  typeToConfirm?: string;
}

export interface PendingConfirm extends ConfirmOptions {
  resolve: (ok: boolean) => void;
}

export const confirmStore = createStore<PendingConfirm | null>(null);

/** Asks in an in-app dialog; resolves true when confirmed. */
export function confirmAction(options: ConfirmOptions): Promise<boolean> {
  confirmStore.get()?.resolve(false);
  return new Promise((resolve) => confirmStore.set({ ...options, resolve }));
}
