import { isSupabaseConfigured } from '@/lib/env';
// Types only: the module itself is loaded on demand below.
import type * as TrackerModule from './tracker';

type Tracker = typeof TrackerModule;

let tracker: Tracker | undefined;
let loading: Promise<Tracker> | undefined;

/** The tracker's code, fetched the first time analytics are allowed. */
export function loadTracker(): Promise<Tracker> {
  loading ??= import('./tracker').then((module) => (tracker = module));
  return loading;
}

export function stopTracker(): void {
  tracker?.stop();
}

/** Counts a form sent, for visitors who accepted analytics. Nothing about the sender is sent. */
export function trackGoal(name: 'registration' | 'inquiry'): void {
  tracker?.goal(name);
}

/** Set by the admin panel at sign-in, so the organising team's own visits are not counted. */
const EXCLUDE_KEY = 'ysf:exclude-analytics';

/**
 * Whether this browser may be tracked at all (consent aside): production builds only, never
 * automated browsers or the organising team's.
 */
export function trackingPossible(): boolean {
  if (!import.meta.env.PROD || !isSupabaseConfigured || navigator.webdriver) return false;
  try {
    return localStorage.getItem(EXCLUDE_KEY) !== '1';
  } catch {
    return true;
  }
}
