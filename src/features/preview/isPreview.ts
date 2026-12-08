/**
 * The site is open inside the admin's preview frame (`?preview` in a frame). Decided once, at
 * start-up, so it stays true while the preview moves between pages.
 */
export const isPreviewFrame =
  typeof window !== 'undefined' &&
  window.parent !== window &&
  new URLSearchParams(window.location.search).has('preview');
