/**
 * Admin texts may mark words to highlight as **like this** (see components/RichText.tsx).
 * This returns the text without the markers, for plain-text places such as structured data.
 */
export function plainText(text: string): string {
  return text.replace(/\*\*(.+?)\*\*/g, '$1');
}

/** The first paragraph of an admin text, without highlight markers: the short version on cards. */
export function firstParagraph(text: string): string {
  return plainText(text.split(/\n\s*\n/)[0]?.trim() ?? '');
}
