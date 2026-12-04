import { Fragment } from 'react';
import { cn } from '@/lib/cn';

interface HighlightedProps {
  text: string;
  /** Style of the <mark>: white bold text on solid brand purple by default (`mark-brand`). */
  className?: string;
}

/**
 * Text typed in the admin panel, where **words like these** are highlighted with <mark>.
 * Rendered as React text, never as HTML.
 */
export function Highlighted({ text, className = 'mark-brand' }: HighlightedProps) {
  // split() with a capture group alternates: plain, highlighted, plain, highlighted, …
  return text.split(/\*\*(.+?)\*\*/g).map((part, index) =>
    index % 2 === 1 ? (
      <mark key={index} className={className}>
        {part}
      </mark>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    ),
  );
}

interface RichTextProps {
  text: string;
  className?: string;
  /** Style of **highlighted** words. */
  highlightClassName?: string;
}

/**
 * Renders text typed in the admin panel safely (no HTML): blank lines start a new paragraph,
 * lines starting with "- " become a bullet list, and **words** are highlighted.
 */
export function RichText({ text, className, highlightClassName }: RichTextProps) {
  const blocks = text
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean);

  return (
    <div className={cn('space-y-4', className)}>
      {blocks.map((block, blockIndex) => {
        const lines = block.split('\n').map((line) => line.trim());
        if (lines.every((line) => /^[-•]\s+/.test(line))) {
          return (
            <ul key={blockIndex} className="space-y-2">
              {lines.map((line, lineIndex) => (
                <li key={lineIndex} className="flex gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-[0.65em] size-1.5 shrink-0 rounded-full bg-primary"
                  />
                  <span>
                    <Highlighted
                      text={line.replace(/^[-•]\s+/, '')}
                      className={highlightClassName}
                    />
                  </span>
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={blockIndex}>
            {lines.map((line, lineIndex) => (
              <Fragment key={lineIndex}>
                {lineIndex > 0 ? <br /> : null}
                <Highlighted text={line} className={highlightClassName} />
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
