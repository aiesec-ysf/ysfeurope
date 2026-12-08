/**
 * Props for a link whose target is typed in the admin: a page of the site ("/register",
 * "/partner-with-us#inquiry") becomes a router link; a full address opens in a new tab;
 * a mailto: link opens the mail app.
 */
export function linkProps(
  href: string,
): { to: string } | { href: string; target?: '_blank'; rel?: string } {
  if (href.startsWith('/')) return { to: href };
  if (href.startsWith('mailto:')) return { href };
  return { href, target: '_blank', rel: 'noopener noreferrer' };
}

/** True for a page of this site. */
export const isInternalLink = (href: string) => href.startsWith('/');
