import { cn } from '@/lib/cn';
import { GlobeSquareIcon, InstagramSquareIcon, LinkedinSquareIcon } from './icons';

const icons = {
  linkedin: LinkedinSquareIcon,
  instagram: InstagramSquareIcon,
  website: GlobeSquareIcon,
} as const;

interface ProfileLinkProps {
  kind: keyof typeof icons;
  href: string;
  /** What the link opens, e.g. "Amira Haddad on LinkedIn" (the icon has no text). */
  label: string;
  /** `sm` on cards, `md` in profiles. */
  size?: 'sm' | 'md';
  className?: string;
}

/**
 * A link to a profile elsewhere (LinkedIn, Instagram, a website) shown as a square brand-purple
 * icon. Opens in a new tab.
 */
export function ProfileLink({ kind, href, label, size = 'sm', className }: ProfileLinkProps) {
  const Icon = icons[kind];
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-md text-primary transition-colors hover:text-primary-dark',
        size === 'md' ? 'size-10' : 'size-7',
        className,
      )}
    >
      <Icon className={size === 'md' ? 'size-7' : 'size-5'} />
    </a>
  );
}
