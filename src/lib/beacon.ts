/**
 * Sends a small POST that still goes out when the page is closing. The body is plain text, so
 * the browser needs no CORS preflight, and the answer is never read.
 */
export function sendBeacon(url: string, body: string): void {
  try {
    if (navigator.sendBeacon(url, body)) return;
  } catch {
    // Not available or refused: try fetch below.
  }
  void fetch(url, { method: 'POST', body, keepalive: true, mode: 'no-cors', credentials: 'omit' })
    // A lost beacon is not worth an error.
    .catch(() => undefined);
}
