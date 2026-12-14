/**
 * Public content is considered fresh for 5 minutes. A page load always revalidates it in the
 * background (the start-up copy is marked stale), and Realtime refreshes it on every change.
 */
export const PUBLIC_STALE_TIME = 5 * 60 * 1000;
