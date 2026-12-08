import { Fragment, type ReactNode } from 'react';
import { Link } from 'react-router';
import { cn } from '@/lib/cn';

/*
 * Text typed in the admin panel, rendered as React elements, never as HTML:
 *   **words**        highlighted (or bold, for long texts such as the privacy policy)
 *   *words*          italic
 *   [label](target)  a link: a page of the site (/register), https://… or mailto:…
 *   ## Heading       a heading (### for a smaller one), on its own line
 *   - item           a bullet list
 *   blank line       a new paragraph
 */

type Emphasis = 'highlight' | 'strong';

interface InlineOptions {
  emphasis: Emphasis;
  /** Style of the <mark> for highlights: white bold text on solid brand purple by default. */
  markClassName: string;
}

const SAFE_LINK = /^(\/|https?:\/\/|mailto:)/i;
// **bold**, [label](target) or *italic*, in that order of precedence.
const INLINE = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)|\*([^*\s][^*]*?)\*/g;

function renderInline(text: string, options: InlineOptions): ReactNode[] {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(INLINE)) {
    const index = match.index ?? 0;
    if (index > last) parts.push(text.slice(last, index));
    const [whole, bold, label, target, italic] = match;
    const key = `${index}`;
    if (bold !== undefined) {
      parts.push(
        options.emphasis === 'strong' ? (
          <strong key={key} className="font-semibold text-ink">
            {bold}
          </strong>
        ) : (
          <mark key={key} className={options.markClassName}>
            {bold}
          </mark>
        ),
      );
    } else if (label !== undefined && target !== undefined) {
      const linkClass =
        'font-semibold text-primary-dark underline underline-offset-4 hover:text-primary';
      parts.push(
        !SAFE_LINK.test(target) ? (
          whole
        ) : target.startsWith('/') ? (
          <Link key={key} to={target} className={linkClass}>
            {label}
          </Link>
        ) : (
          <a
            key={key}
            href={target}
            className={linkClass}
            {...(target.startsWith('mailto:')
              ? {}
              : { target: '_blank', rel: 'noopener noreferrer' })}
          >
            {label}
          </a>
        ),
      );
    } else if (italic !== undefined) {
      parts.push(<em key={key}>{italic}</em>);
    }
    last = index + whole.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

interface HighlightedProps {
  text: string;
  /** Style of the <mark>: white bold text on solid brand purple by default (`mark-brand`). */
  className?: string;
}

/** One line of admin text with its **highlights**, *italics* and [links](…). */
export function Highlighted({ text, className = 'mark-brand' }: HighlightedProps) {
  return <>{renderInline(text, { emphasis: 'highlight', markClassName: className })}</>;
}

interface RichTextProps {
  text: string;
  className?: string;
  /** Style of **highlighted** words. */
  highlightClassName?: string;
  /** `strong`: **words** are bold instead of highlighted (long texts such as policies). */
  emphasis?: Emphasis;
}

/** Paragraphs, headings and lists of admin text; see the syntax at the top of this file. */
export function RichText({
  text,
  className,
  highlightClassName = 'mark-brand',
  emphasis = 'highlight',
}: RichTextProps) {
  const options: InlineOptions = { emphasis, markClassName: highlightClassName };
  const blocks = text
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean);

  return (
    <div className={cn('space-y-4', className)}>
      {blocks.map((block, blockIndex) => {
        const lines = block.split('\n').map((line) => line.trim());
        const heading = /^(#{2,3})\s+(.+)$/.exec(lines[0] ?? '');
        if (heading && lines.length === 1) {
          const Tag = heading[1] === '##' ? 'h2' : 'h3';
          return (
            <Tag
              key={blockIndex}
              className={cn(
                'font-semibold text-ink first:mt-0',
                Tag === 'h2' ? 'pt-6 text-h3' : 'pt-3 text-lg',
              )}
            >
              {renderInline(heading[2] ?? '', options)}
            </Tag>
          );
        }
        if (lines.every((line) => /^[-•]\s+/.test(line))) {
          return (
            <ul key={blockIndex} className="space-y-2">
              {lines.map((line, lineIndex) => (
                <li key={lineIndex} className="flex gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-[0.65em] size-1.5 shrink-0 rounded-full bg-primary"
                  />
                  <span>{renderInline(line.replace(/^[-•]\s+/, ''), options)}</span>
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
                {renderInline(line, options)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
