import { useId } from 'react';

export type DecorVariant = 'waves' | 'ripples' | 'bubbles';

const WAVES = [
  'M-40 210 C 220 110, 440 320, 720 200 S 1180 80, 1480 190',
  'M-40 245 C 240 145, 460 355, 740 235 S 1200 115, 1480 225',
  'M-40 280 C 260 180, 480 390, 760 270 S 1220 150, 1480 260',
  'M-40 315 C 280 215, 500 425, 780 305 S 1240 185, 1480 295',
];

/** Speech bubble in the spirit of the YouthSpeak logo. */
const BUBBLE =
  'M60 8C90 8 112 30 112 58C112 86 90 108 60 108C51 108 43 106 36 102L12 112L19 90C11 81 8 70 8 58C8 30 30 8 60 8Z';

const line = {
  stroke: 'currentColor',
  strokeWidth: 1.5,
  vectorEffect: 'non-scaling-stroke' as const,
};

/**
 * Subtle background graphics for white sections, in brand purple at low opacity: flowing
 * lines (a dialogue between generations), ripples (a voice being heard, like the megaphone
 * in the logo) and speech bubbles. Soft glows give the glass cards something to blur.
 * Purely decorative: hidden from screen readers and never in the way of a click.
 */
export function SectionDecor({ variant }: { variant: DecorVariant }) {
  const patternId = useId();

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {variant === 'waves' ? (
        <>
          <div className="absolute -top-32 -right-24 size-[26rem] rounded-full bg-primary/10 blur-3xl" />
          <div className="absolute -bottom-40 -left-24 size-[24rem] rounded-full bg-primary-light/15 blur-3xl" />
          <svg
            viewBox="0 0 1440 400"
            preserveAspectRatio="none"
            fill="none"
            className="absolute inset-x-0 bottom-0 h-56 w-full text-primary sm:h-72"
          >
            {WAVES.map((d, i) => (
              <path key={d} d={d} {...line} strokeOpacity={0.2 - i * 0.04} />
            ))}
          </svg>
        </>
      ) : null}

      {variant === 'ripples' ? (
        <>
          <div className="absolute -bottom-32 -left-32 size-[26rem] rounded-full bg-primary/10 blur-3xl" />
          <svg
            viewBox="0 0 800 800"
            fill="none"
            className="absolute -top-64 -right-64 size-[32rem] text-primary sm:-top-80 sm:-right-80 sm:size-[46rem]"
          >
            {[150, 220, 290, 360].map((r, i) => (
              <circle key={r} cx="400" cy="400" r={r} {...line} strokeOpacity={0.2 - i * 0.04} />
            ))}
          </svg>
        </>
      ) : null}

      {variant === 'bubbles' ? (
        <>
          <div className="absolute top-1/4 -right-32 size-[24rem] rounded-full bg-primary/10 blur-3xl" />
          <svg
            viewBox="0 0 120 120"
            fill="none"
            className="absolute -bottom-10 -left-12 size-64 text-primary sm:size-80"
          >
            <path d={BUBBLE} {...line} strokeOpacity={0.16} />
          </svg>
          <svg
            viewBox="0 0 120 120"
            fill="none"
            className="absolute top-12 right-[6%] size-24 -scale-x-100 text-primary sm:size-32"
          >
            <path d={BUBBLE} {...line} strokeOpacity={0.14} />
          </svg>
          <svg className="absolute right-[18%] bottom-10 h-28 w-44 text-primary">
            <defs>
              <pattern id={patternId} width="16" height="16" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1.5" fill="currentColor" fillOpacity="0.22" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#${patternId})`} />
          </svg>
        </>
      ) : null}
    </div>
  );
}
