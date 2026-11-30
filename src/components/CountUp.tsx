import { useEffect, useRef, useState } from 'react';

interface ParsedFigure {
  prefix: string;
  number: number;
  decimals: number;
  grouped: boolean;
  suffix: string;
}

/** "200+" → 200 with suffix "+"; "€2,500" → 2500 with prefix "€". null if there is no number. */
function parseFigure(value: string): ParsedFigure | null {
  const match = /^(\D*?)(\d[\d,]*(?:\.\d+)?)(.*)$/s.exec(value);
  if (!match) return null;
  const [, prefix = '', digits = '', suffix = ''] = match;
  const number = Number(digits.replace(/,/g, ''));
  if (!Number.isFinite(number)) return null;
  return {
    prefix,
    number,
    decimals: digits.split('.')[1]?.length ?? 0,
    grouped: digits.includes(','),
    suffix,
  };
}

function formatFigure(figure: ParsedFigure, progress: number): string {
  const current = figure.number * progress;
  const text = new Intl.NumberFormat('en-GB', {
    minimumFractionDigits: figure.decimals,
    maximumFractionDigits: figure.decimals,
    useGrouping: figure.grouped,
  }).format(figure.decimals ? current : Math.round(current));
  return figure.prefix + text + figure.suffix;
}

const easeOut = (t: number) => 1 - (1 - t) ** 3;

/**
 * Whether the element is really on screen: inside the viewport AND not hidden under something
 * else, such as the sticky header.
 */
function isUncovered(el: HTMLElement): boolean {
  const rect = el.getBoundingClientRect();
  if (rect.bottom <= 0 || rect.top >= window.innerHeight) return false;
  const topmost = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
  const host = el.closest('section') ?? el.parentElement;
  return Boolean(topmost && host?.contains(topmost));
}

interface CountUpProps {
  /** The figure as typed in the admin panel, e.g. "200+". */
  value: string;
  duration?: number;
}

/**
 * Counts a key figure up from zero every time it comes (back) into view. Prerendered HTML,
 * screen readers and people who prefer reduced motion get the final value straight away.
 */
export function CountUp({ value, duration = 1400 }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  // Starts at the final value, so the prerendered page and the first render show it.
  const [progress, setProgress] = useState(1);

  useEffect(() => {
    const el = ref.current;
    if (!el || !parseFigure(value)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    // null until the first check: a figure that starts off screen is set to 0 right away,
    // so it never flashes its final value before counting up.
    let visible: boolean | null = null;
    let countFrame = 0;
    let checkFrame = 0;

    const count = () => {
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        setProgress(easeOut(t));
        if (t < 1) countFrame = requestAnimationFrame(tick);
      };
      countFrame = requestAnimationFrame(tick);
    };

    const check = () => {
      checkFrame = 0;
      const nowVisible = isUncovered(el);
      if (nowVisible === visible) return;
      visible = nowVisible;
      cancelAnimationFrame(countFrame);
      // Reset while hidden, so the next appearance counts up again.
      if (visible) count();
      else setProgress(0);
    };

    const schedule = () => {
      if (!checkFrame) checkFrame = requestAnimationFrame(check);
    };

    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(checkFrame);
      cancelAnimationFrame(countFrame);
    };
  }, [value, duration]);

  const figure = parseFigure(value);
  if (!figure) return value;

  return (
    <span className="inline-grid">
      {/* The final value reserves the width, so counting never shifts the layout. */}
      <span aria-hidden="true" className="invisible col-start-1 row-start-1">
        {value}
      </span>
      <span ref={ref} aria-hidden="true" className="col-start-1 row-start-1 tabular-nums">
        {formatFigure(figure, progress)}
      </span>
      <span className="sr-only">{value}</span>
    </span>
  );
}
