import type { CSSProperties } from 'react';
import { cn } from '@/lib/cn';

interface TickerProps {
  /** Short phrases, e.g. ["Free to participate", "Limited places"]. */
  items: string[];
  className?: string;
}

/**
 * A line of short phrases scrolling by in a loop (styles: `.marquee`, `.marquee-ticker` in
 * index.css). Pauses under the mouse; people who prefer reduced motion get the still text.
 */
export function Ticker({ items, className }: TickerProps) {
  // Roughly constant speed, whatever the amount of text.
  const seconds = Math.max(12, Math.round(items.join('').length * 0.4));
  const group = (copy: boolean) => (
    <ul className="marquee-group" aria-hidden={copy || undefined}>
      {items.map((item) => (
        <li key={item} className="ticker-item">
          {item}
        </li>
      ))}
    </ul>
  );
  return (
    <div
      className={cn('marquee marquee-ticker', className)}
      style={{ '--marquee-duration': `${seconds}s` } as CSSProperties}
    >
      {group(false)}
      {group(true)}
    </div>
  );
}
