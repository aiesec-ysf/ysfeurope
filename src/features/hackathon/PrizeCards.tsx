import type { CSSProperties } from 'react';
import { cn } from '@/lib/cn';
import type { HackathonItem } from '@/lib/types';

/** Hovering a prize lights it up in gold. */
const GOLD_GLOW =
  'inset 0 1px 0 rgb(255 255 255 / 0.2), 0 0 0 1px rgb(242 193 78 / 0.35), 0 24px 60px -18px rgb(242 193 78 / 0.5)';

interface PrizeCardsProps {
  prizes: HackathonItem[];
  /** Level of each prize's title, one below the section's heading. */
  headingLevel?: 'h3' | 'h4';
  className?: string;
}

/**
 * The hackathon prizes, for dark sections: gold glass cards with a moving gold border, shining
 * titles and a light sweep that crosses them one after the other. Gold is used for prizes only.
 */
export function PrizeCards({ prizes, headingLevel: Heading = 'h3', className }: PrizeCardsProps) {
  return (
    <div className={cn('relative', className)}>
      {/* A warm glow behind the prizes, picked up by the glass cards. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -z-10 h-64 w-4/5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold/15 blur-3xl"
      />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {prizes.map((prize, index) => (
          <li key={prize.id}>
            <div
              className="glass shimmer h-full hover-lift moving-border rounded-card p-6 glass-gold"
              style={
                {
                  '--shimmer-delay': `${index * 0.45}s`,
                  '--lift-shadow': GOLD_GLOW,
                } as CSSProperties
              }
            >
              <Heading className="gold-text text-xl font-bold">{prize.title}</Heading>
              {prize.subtitle ? (
                <p className="mt-1 text-xs font-semibold tracking-[0.12em] text-gold-light/90 uppercase">
                  {prize.subtitle}
                </p>
              ) : null}
              {prize.description ? (
                <p className="mt-3 text-sm text-white/80">{prize.description}</p>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
