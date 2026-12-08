import { useSearchParams } from 'react-router';
import { cn } from '@/lib/cn';
import { mayLeave } from '../lib/unsaved';
import { Collection } from './CollectionPage';
import { COLLECTIONS } from './collections';

const PARTS = [
  { id: 'sessions', label: 'Sessions', def: COLLECTIONS.sessions },
  { id: 'days', label: 'Days', def: COLLECTIONS.days },
  { id: 'tracks', label: 'Tracks', def: COLLECTIONS.tracks },
] as const;

/** The programme: sessions (with speakers), the days and the parallel tracks. */
export default function AgendaPage() {
  const [params, setParams] = useSearchParams();
  const part = PARTS.find((item) => item.id === params.get('part')) ?? PARTS[0];

  const nav = (
    <nav aria-label="Parts of the agenda" className="border-a-border flex gap-1 border-b">
      {PARTS.map((item) => (
        <button
          key={item.id}
          type="button"
          aria-current={item.id === part.id ? 'page' : undefined}
          onClick={() => void mayLeave().then((ok) => ok && setParams({ part: item.id }))}
          className={cn(
            '-mb-px border-b-2 px-3 py-2 font-medium',
            item.id === part.id
              ? 'border-a-accent text-a-text'
              : 'text-a-muted hover:text-a-text border-transparent',
          )}
        >
          {item.label}
        </button>
      ))}
    </nav>
  );

  return <Collection key={part.id} def={part.def} heading="Agenda" intro={nav} />;
}
