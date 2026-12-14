import { CountUp } from '@/components/CountUp';
import { cn } from '@/lib/cn';
import type { KeyFigure } from '@/lib/types';

/** Big numbers that count up when they scroll into view, each with its label underneath. */
export function FiguresList({ figures, className }: { figures: KeyFigure[]; className?: string }) {
  return (
    <dl className={cn('grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4', className)}>
      {figures.map((figure) => (
        <div key={figure.id} className="flex flex-col-reverse border-l-[3px] border-primary pl-5">
          <dt className="mt-2 text-muted">{figure.label}</dt>
          <dd className="text-[2.5rem] leading-none font-bold tracking-tight text-primary sm:text-5xl lg:text-6xl">
            <CountUp value={figure.value} />
          </dd>
        </div>
      ))}
    </dl>
  );
}
