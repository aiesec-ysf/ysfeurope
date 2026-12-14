import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import { confirmAction } from '../ui/confirm';
import { createStore, useStore } from './store';

/** Editors with changes that are not saved yet. */
const unsaved = createStore<ReadonlySet<string>>(new Set());

function mark(id: string, value: boolean) {
  const current = unsaved.get();
  if (current.has(id) === value) return;
  const next = new Set(current);
  if (value) next.add(id);
  else next.delete(id);
  unsaved.set(next);
}

export const hasUnsaved = () => unsaved.get().size > 0;
export const useHasUnsaved = () => useStore(unsaved).size > 0;

/** Registers an editor's unsaved state while it is on screen. */
export function useUnsaved(id: string, value: boolean): void {
  useEffect(() => mark(id, value), [id, value]);
  useEffect(() => () => mark(id, false), [id]);
}

/** Asks before unsaved changes are thrown away; true when it is fine to go on. */
export async function mayLeave(): Promise<boolean> {
  if (!hasUnsaved()) return true;
  const ok = await confirmAction({
    title: 'Leave without saving?',
    description: 'Your changes on this screen are not saved yet and will be lost.',
    confirmLabel: 'Discard changes',
    cancelLabel: 'Keep editing',
  });
  if (ok) unsaved.set(new Set());
  return ok;
}

/** Ctrl+S / Cmd+S saves in editors. */
export function useSaveShortcut(save: () => void, enabled = true): void {
  const latest = useRef(save);
  useEffect(() => {
    latest.current = save;
  });
  useEffect(() => {
    if (!enabled) return;
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 's') {
        event.preventDefault();
        latest.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enabled]);
}

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

/**
 * Guards unsaved changes: closing or reloading the tab asks the browser's question, and links
 * inside the admin ask first.
 */
export function useLeaveGuard(): void {
  const navigate = useNavigate();
  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!hasUnsaved()) return;
      event.preventDefault();
      event.returnValue = '';
    };
    const onClick = (event: MouseEvent) => {
      if (!hasUnsaved() || event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!(link instanceof HTMLAnchorElement) || link.target === '_blank') return;
      const url = new URL(link.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      void mayLeave().then((ok) => {
        if (!ok) return;
        const path = url.pathname.startsWith(BASE) ? url.pathname.slice(BASE.length) : url.pathname;
        void navigate(`${path || '/'}${url.search}`);
      });
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    document.addEventListener('click', onClick, true);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      document.removeEventListener('click', onClick, true);
    };
  }, [navigate]);
}
