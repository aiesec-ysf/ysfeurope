import {
  ExternalLink,
  Keyboard,
  KeyRound,
  LogOut,
  Menu as MenuIcon,
  Monitor,
  Moon,
  Search,
  Sun,
} from 'lucide-react';
import { useAuth, useStaff } from '../auth/context';
import { setPrefs, usePrefs, type ThemeChoice } from '../lib/prefs';
import { adminButton } from '../ui/buttonStyles';
import { IconButton } from '../ui/Button';
import { MOD } from '../lib/keys';
import { Kbd } from '../ui/Kbd';
import { Menu } from '../ui/Menu';

const THEMES: { value: ThemeChoice; label: string; Icon: typeof Sun }[] = [
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
  { value: 'system', label: 'Like my device', Icon: Monitor },
];

interface TopBarProps {
  onOpenMenu: () => void;
  onSearch: () => void;
  onShortcuts: () => void;
  onPassword: () => void;
}

/** Search, the live site, the theme and the account, on every screen. */
export function TopBar({ onOpenMenu, onSearch, onShortcuts, onPassword }: TopBarProps) {
  const { signOut } = useAuth();
  const { profile, user } = useStaff();
  const { theme } = usePrefs();
  const name = profile.full_name || user.email || 'Team member';
  const initials = name
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
  const ThemeIcon = THEMES.find((option) => option.value === theme)?.Icon ?? Monitor;

  return (
    <header className="border-a-border bg-a-bg/85 sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b px-3 backdrop-blur sm:px-4 lg:px-6">
      <IconButton label="Open the menu" className="lg:hidden" onClick={onOpenMenu}>
        <MenuIcon aria-hidden="true" />
      </IconButton>

      <button
        type="button"
        onClick={onSearch}
        aria-keyshortcuts="Control+K Meta+K"
        className="border-a-border bg-a-surface text-a-faint hover:border-a-faint flex h-9 min-w-0 flex-1 items-center gap-2.5 rounded-md border px-3 text-left transition-colors sm:max-w-md"
      >
        <Search aria-hidden="true" className="size-4 shrink-0" />
        <span className="min-w-0 flex-1 truncate">Search or jump to…</span>
        <span className="hidden items-center gap-1 sm:flex">
          <Kbd>{MOD}</Kbd>
          <Kbd>K</Kbd>
        </span>
      </button>

      <div className="ml-auto flex items-center gap-1">
        {/* On phones the palette and the menu offer the live site; the top bar keeps room. */}
        <span className="hidden sm:block">
          <a
            href={import.meta.env.BASE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={adminButton('ghost', 'md')}
          >
            View live site
            <ExternalLink aria-hidden="true" className="size-4" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </span>

        <Menu
          trigger={(props) => (
            <IconButton
              label={`Theme: ${theme === 'system' ? 'like my device' : theme}`}
              {...props}
            >
              <ThemeIcon aria-hidden="true" />
            </IconButton>
          )}
          items={THEMES.map(({ value, label, Icon }) => ({
            label,
            checked: value === theme,
            icon: <Icon aria-hidden="true" />,
            onSelect: () => setPrefs({ theme: value }),
          }))}
        />

        <Menu
          header={
            <>
              <p className="truncate font-medium">{profile.full_name || user.email}</p>
              <p className="text-a-muted truncate text-[0.8125rem]">
                {profile.full_name ? `${user.email} · ` : ''}
                {profile.role === 'admin' ? 'Admin' : 'Editor'}
              </p>
            </>
          }
          trigger={(props) => (
            <button
              type="button"
              aria-label={`Account: ${name}`}
              className="bg-a-accent-soft text-a-accent-text ring-offset-a-bg hover:ring-a-border ml-1 flex size-8 items-center justify-center rounded-full text-[0.75rem] font-semibold ring-offset-2 hover:ring-2"
              {...props}
            >
              {initials || '?'}
            </button>
          )}
          items={[
            {
              label: 'Set a password',
              icon: <KeyRound aria-hidden="true" />,
              onSelect: onPassword,
            },
            {
              label: 'Keyboard shortcuts',
              icon: <Keyboard aria-hidden="true" />,
              onSelect: onShortcuts,
            },
            {
              label: 'Sign out',
              icon: <LogOut aria-hidden="true" />,
              tone: 'danger',
              onSelect: () => void signOut(),
            },
          ]}
        />
      </div>
    </header>
  );
}
