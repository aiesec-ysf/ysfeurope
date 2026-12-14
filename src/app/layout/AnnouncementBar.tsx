import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { isInternalLink } from '@/lib/links';
import { cn } from '@/lib/cn';

interface AnnouncementBarProps {
  text: string;
  link: string;
  /** Folds away once the page scrolls, so it never takes space from the content. */
  collapsed: boolean;
}

/**
 * The announcement set in the admin, in a slim strip above the menu. Its height is the
 * --announcement-height variable (set by the layout), which the page heroes add to their top
 * padding, so nothing jumps.
 */
export function AnnouncementBar({ text, link, collapsed }: AnnouncementBarProps) {
  const content = (
    <>
      <span className="truncate">{text}</span>
      {link ? <ArrowRight aria-hidden="true" className="size-4 shrink-0" /> : null}
    </>
  );
  const linkClass =
    'flex h-full items-center justify-center gap-2 px-4 underline-offset-4 hover:underline';

  return (
    <div
      className={cn(
        'grid bg-primary-dark text-sm font-medium text-white transition-[grid-template-rows] duration-300 ease-soft on-dark',
        collapsed ? 'grid-rows-[0fr]' : 'grid-rows-[1fr]',
      )}
      aria-hidden={collapsed || undefined}
    >
      <div className="overflow-hidden">
        <div className="h-[var(--announcement-height)]">
          {link ? (
            isInternalLink(link) ? (
              <Link to={link} className={linkClass} tabIndex={collapsed ? -1 : undefined}>
                {content}
              </Link>
            ) : (
              <a
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                className={linkClass}
                tabIndex={collapsed ? -1 : undefined}
              >
                {content}
              </a>
            )
          ) : (
            <p className="flex h-full items-center justify-center px-4">{content}</p>
          )}
        </div>
      </div>
    </div>
  );
}
