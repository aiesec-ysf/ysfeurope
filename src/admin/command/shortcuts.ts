import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import { ALL_NAV } from '../layout/nav';
import { MOD } from '../lib/keys';
import { mayLeave } from '../lib/unsaved';

export interface Shortcut {
  keys: string[];
  label: string;
}

/** Everything the "?" cheat sheet lists. */
export const SHORTCUTS: { group: string; items: Shortcut[] }[] = [
  {
    group: 'Everywhere',
    items: [
      { keys: [MOD, 'K'], label: 'Search or jump to any screen' },
      { keys: ['?'], label: 'Show these shortcuts' },
      { keys: ['['], label: 'Collapse or expand the sidebar' },
      { keys: ['Esc'], label: 'Close a dialog, menu or panel' },
    ],
  },
  {
    group: 'Go to',
    items: ALL_NAV.filter((item) => item.go).map((item) => ({
      keys: ['G', (item.go ?? '').toUpperCase()],
      label: item.label,
    })),
  },
  {
    group: 'In editors',
    items: [{ keys: [MOD, 'S'], label: 'Save and publish' }],
  },
];

/** Typing in a field: single-key shortcuts must not fire then. */
function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.tagName === 'SELECT'
  );
}

interface Handlers {
  openPalette: () => void;
  openHelp: () => void;
  toggleSidebar: () => void;
}

/** The admin's keyboard shortcuts (see SHORTCUTS). */
export function useShortcuts(handlers: Handlers): void {
  const navigate = useNavigate();
  const latest = useRef(handlers);
  useEffect(() => {
    latest.current = handlers;
  });

  useEffect(() => {
    let awaitingGo = 0;
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        latest.current.openPalette();
        return;
      }
      // AltGr (Ctrl + Alt on Windows) types "[" and "?" on many European keyboards: allow it.
      const altGraph = event.ctrlKey && event.altKey;
      if (event.metaKey || (event.ctrlKey && !altGraph) || isTyping(event.target)) return;
      // A dialog is open: it owns the keyboard.
      if (document.querySelector('dialog[open]')) return;

      if (event.key === '?' || (event.code === 'Slash' && event.shiftKey)) {
        event.preventDefault();
        latest.current.openHelp();
      } else if (event.key === '[' || (event.code === 'BracketLeft' && !event.shiftKey)) {
        event.preventDefault();
        latest.current.toggleSidebar();
      } else if (event.altKey) {
        return;
      } else if (event.key === 'g' || event.key === 'G') {
        awaitingGo = Date.now();
      } else if (awaitingGo && Date.now() - awaitingGo < 1500) {
        awaitingGo = 0;
        const target = ALL_NAV.find((item) => item.go === event.key.toLowerCase());
        if (target) {
          event.preventDefault();
          void mayLeave().then((ok) => ok && navigate(target.to));
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate]);
}
