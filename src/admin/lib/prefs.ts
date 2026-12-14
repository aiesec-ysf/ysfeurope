import { createStore, useStore } from './store';

export type ThemeChoice = 'system' | 'light' | 'dark';

/** The admin's own settings in this browser: theme and sidebar. */
export interface AdminPrefs {
  theme: ThemeChoice;
  sidebarCollapsed: boolean;
  /** Editors show the live preview beside the form (wide screens). */
  preview: boolean;
  /** Columns shown in the registrations table. */
  registrationColumns: string[] | null;
}

const KEY = 'ysf:admin-prefs';
const DEFAULTS: AdminPrefs = {
  theme: 'system',
  sidebarCollapsed: false,
  preview: true,
  registrationColumns: null,
};

function read(): AdminPrefs {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (!value || typeof value !== 'object') return DEFAULTS;
    const { theme, sidebarCollapsed, preview, registrationColumns } = value as Partial<AdminPrefs>;
    return {
      theme: theme === 'light' || theme === 'dark' ? theme : 'system',
      sidebarCollapsed: sidebarCollapsed === true,
      preview: preview !== false,
      registrationColumns:
        Array.isArray(registrationColumns) &&
        registrationColumns.every((c) => typeof c === 'string')
          ? registrationColumns
          : null,
    };
  } catch {
    return DEFAULTS;
  }
}

export const prefsStore = createStore(read());

export function setPrefs(patch: Partial<AdminPrefs>): void {
  const next = { ...prefsStore.get(), ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage blocked: the choice lasts until the page is closed.
  }
  prefsStore.set(next);
}

export const usePrefs = () => useStore(prefsStore);

const darkQuery =
  typeof window === 'undefined' ? null : window.matchMedia('(prefers-color-scheme: dark)');
const systemDark = createStore(darkQuery?.matches ?? false);
darkQuery?.addEventListener('change', (event) => systemDark.set(event.matches));

/** The theme in use: the one chosen, or the system's. */
export function useResolvedTheme(): 'light' | 'dark' {
  const { theme } = usePrefs();
  const dark = useStore(systemDark);
  if (theme === 'system') return dark ? 'dark' : 'light';
  return theme;
}
