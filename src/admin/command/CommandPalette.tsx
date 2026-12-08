import { useQuery } from '@tanstack/react-query';
import {
  CornerDownLeft,
  ExternalLink,
  Keyboard,
  LogOut,
  Moon,
  Search,
  Sun,
  ToggleLeft,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { cn } from '@/lib/cn';
import { supabase } from '@/lib/supabase';
import { useAuth, useStaff } from '../auth/context';
import { useRegistrationToggle } from '../data/settings';
import { humanize } from '../lib/format';
import { mayLeave } from '../lib/unsaved';
import { setPrefs, useResolvedTheme } from '../lib/prefs';
import { ALL_NAV } from '../layout/nav';
import { Kbd } from '../ui/Kbd';

interface Command {
  id: string;
  group: string;
  label: string;
  icon: LucideIcon;
  /** Extra words that match. */
  keywords?: string;
  /** Shown on the right, e.g. a status. */
  hint?: string;
  run: () => void;
}

/** All words of the query appear in the label or keywords; labels that start with it come first. */
function rank(commands: Command[], query: string): Command[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return commands;
  return commands
    .map((command) => {
      const haystack = `${command.label} ${command.keywords ?? ''} ${command.group}`.toLowerCase();
      if (!words.every((word) => haystack.includes(word))) return null;
      const score = command.label.toLowerCase().startsWith(words[0] ?? '') ? 0 : 1;
      return { command, score };
    })
    .filter((entry): entry is { command: Command; score: number } => entry !== null)
    .sort((a, b) => a.score - b.score)
    .map((entry) => entry.command);
}

/** Characters PostgREST's filter syntax uses; dropped from searches. */
const cleanSearch = (text: string) => text.replace(/[,()*%\\:"']/g, ' ').trim();

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onShortcuts: () => void;
}

/** Ctrl/⌘ K: jump to any screen, run an action, or find a registration by name or email. */
export function CommandPalette({ open, onClose, onShortcuts }: CommandPaletteProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const listId = useId();
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const { isAdmin } = useStaff();
  const theme = useResolvedTheme();
  const registration = useRegistrationToggle();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      setQuery('');
      setActive(0);
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Registrations by name or email, once two characters are typed.
  const search = cleanSearch(query);
  const people = useQuery({
    queryKey: ['admin', 'registrations', 'palette', search],
    enabled: open && search.length >= 2,
    staleTime: 10_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('registrations')
        .select('id, full_name, email, status')
        .or(`full_name.ilike.*${search}*,email.ilike.*${search}*`)
        .order('created_at', { ascending: false })
        .limit(6);
      if (error) throw error;
      return data;
    },
  });

  const commands = useMemo<Command[]>(() => {
    const go = (to: string) => () => void mayLeave().then((ok) => ok && navigate(to));
    const list: Command[] = ALL_NAV.map((item) => ({
      id: `go:${item.to}`,
      group: 'Go to',
      label: item.label,
      icon: item.icon,
      keywords: item.keywords,
      hint: item.go ? `G ${item.go.toUpperCase()}` : undefined,
      run: go(item.to),
    }));
    if (isAdmin && registration.state) {
      const isOpen = registration.state.registration_open;
      list.push({
        id: 'action:registration',
        group: 'Actions',
        label: isOpen ? 'Close registration' : 'Open registration',
        icon: ToggleLeft,
        keywords: 'registration form open close',
        run: () => registration.set(!isOpen),
      });
    }
    list.push(
      {
        id: 'action:theme',
        group: 'Actions',
        label: theme === 'dark' ? 'Switch to the light theme' : 'Switch to the dark theme',
        icon: theme === 'dark' ? Sun : Moon,
        keywords: 'theme dark light mode',
        run: () => setPrefs({ theme: theme === 'dark' ? 'light' : 'dark' }),
      },
      {
        id: 'action:site',
        group: 'Actions',
        label: 'View the live site',
        icon: ExternalLink,
        keywords: 'website public open',
        run: () => window.open(import.meta.env.BASE_URL, '_blank', 'noopener'),
      },
      {
        id: 'action:shortcuts',
        group: 'Actions',
        label: 'Keyboard shortcuts',
        icon: Keyboard,
        keywords: 'keys help',
        run: onShortcuts,
      },
      {
        id: 'action:signout',
        group: 'Actions',
        label: 'Sign out',
        icon: LogOut,
        keywords: 'log out logout',
        run: () => void signOut(),
      },
    );
    return list;
  }, [navigate, isAdmin, registration, theme, onShortcuts, signOut]);

  const results = useMemo(() => {
    const found = rank(commands, query);
    const matches: Command[] = (people.data ?? []).map((person) => ({
      id: `person:${person.id}`,
      group: 'Registrations',
      label: person.full_name,
      icon: UserRound,
      hint: `${person.email} · ${humanize(person.status)}`,
      run: () =>
        void mayLeave().then((ok) => ok && navigate(`/admin/registrations?open=${person.id}`)),
    }));
    return [...found, ...matches];
  }, [commands, query, people.data, navigate]);

  const current = Math.min(active, Math.max(results.length - 1, 0));
  const run = (command: Command | undefined) => {
    if (!command) return;
    onClose();
    command.run();
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((current + step + results.length) % Math.max(results.length, 1));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      run(results[current]);
    }
  };

  // Keeps the highlighted item in view.
  useEffect(() => {
    document.getElementById(`${listId}-${current}`)?.scrollIntoView({ block: 'nearest' });
  }, [current, listId]);

  let lastGroup = '';
  return (
    // Only clicks on the backdrop itself close it; keyboard users have Esc.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={ref}
      aria-label="Search or jump to"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="border-a-border bg-a-surface text-a-text shadow-a-pop mx-auto mt-[12vh] w-[calc(100%-2rem)] max-w-xl overflow-hidden rounded-xl border p-0 backdrop:bg-black/40"
    >
      {open ? (
        <>
          <div className="border-a-border flex items-center gap-3 border-b px-4">
            <Search aria-hidden="true" className="text-a-faint size-[18px] shrink-0" />
            <input
              ref={input}
              role="combobox"
              aria-expanded="true"
              aria-controls={listId}
              aria-activedescendant={results.length ? `${listId}-${current}` : undefined}
              aria-label="Search or jump to"
              placeholder="Search screens, actions, registrations…"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActive(0);
              }}
              onKeyDown={onKeyDown}
              className="text-a-text placeholder:text-a-faint h-12 min-w-0 flex-1 bg-transparent text-[0.9375rem] outline-none"
            />
            <Kbd>Esc</Kbd>
          </div>
          <ul
            id={listId}
            role="listbox"
            aria-label="Results"
            className="max-h-[50vh] overflow-y-auto p-2"
          >
            {results.length === 0 ? (
              <li className="text-a-muted px-3 py-8 text-center">
                {people.isFetching ? 'Searching registrations…' : `Nothing matches “${query}”.`}
              </li>
            ) : (
              results.map((command, index) => {
                const heading = command.group !== lastGroup ? command.group : null;
                lastGroup = command.group;
                const Icon = command.icon;
                return (
                  <li key={command.id} role="presentation">
                    {heading ? (
                      <p
                        aria-hidden="true"
                        className="text-a-faint px-2.5 pt-2.5 pb-1 text-[0.6875rem] font-semibold tracking-wider uppercase"
                      >
                        {heading}
                      </p>
                    ) : null}
                    {/* The keyboard works through the search box (combobox pattern). */}
                    {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events */}
                    <div
                      id={`${listId}-${index}`}
                      role="option"
                      aria-selected={index === current}
                      tabIndex={-1}
                      onPointerMove={() => setActive(index)}
                      onClick={() => run(command)}
                      className={cn(
                        'flex cursor-pointer items-center gap-3 rounded-md px-2.5 py-2',
                        index === current ? 'bg-a-hover text-a-text' : 'text-a-text',
                      )}
                    >
                      <Icon aria-hidden="true" className="text-a-muted size-4 shrink-0" />
                      <span className="min-w-0 flex-1 truncate">{command.label}</span>
                      {command.hint ? (
                        <span className="text-a-faint max-w-[45%] shrink-0 truncate text-[0.8125rem]">
                          {command.hint}
                        </span>
                      ) : null}
                      {index === current ? (
                        <CornerDownLeft
                          aria-hidden="true"
                          className="text-a-faint size-3.5 shrink-0"
                        />
                      ) : null}
                    </div>
                  </li>
                );
              })
            )}
          </ul>
        </>
      ) : null}
    </dialog>
  );
}
