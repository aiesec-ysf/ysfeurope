/**
 * Admin texts may mark words to highlight as **like this** (see components/RichText.tsx).
 * This returns the text without the markers, for plain-text places such as structured data.
 */
export function plainText(text: string): string {
  return text.replace(/\*\*(.+?)\*\*/g, '$1');
}
