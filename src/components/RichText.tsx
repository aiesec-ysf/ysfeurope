import { Fragment } from 'react';
import { cn } from '@/lib/cn';

/**
 * Renders text typed in the admin panel safely (no HTML):
 * blank lines start a new paragraph, lines starting with "- " become a bullet list.
 */
export function RichText({ text, className }: { text: string; className?: string }) {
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
                  <span>{line.replace(/^[-•]\s+/, '')}</span>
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
                {line}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
