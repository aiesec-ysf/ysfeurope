import { WifiOff } from 'lucide-react';
import { Suspense, useCallback, useState } from 'react';
import { Outlet } from 'react-router';
import { PasswordForm } from '../auth/PasswordForm';
import { useStaff } from '../auth/context';
import { CommandPalette } from '../command/CommandPalette';
import { ShortcutsDialog } from '../command/ShortcutsDialog';
import { useShortcuts } from '../command/shortcuts';
import { useUnreadInquiries } from '../dashboard/queries';
import { useAdminRealtime } from '../data/realtime';
import { setPrefs, usePrefs } from '../lib/prefs';
import { useLeaveGuard } from '../lib/unsaved';
import { useOnline } from '../lib/useOnline';
import { Skeleton } from '../ui/Skeleton';
import { Dialog } from '../ui/Dialog';
import { MobileNav } from './MobileNav';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

/** The admin's frame: sidebar, top bar, the current screen, and what floats above it. */
export function AdminLayout() {
  const { user } = useStaff();
  const { sidebarCollapsed } = usePrefs();
  const online = useOnline();
  const [palette, setPalette] = useState(false);
  const [help, setHelp] = useState(false);
  const [menu, setMenu] = useState(false);
  const [password, setPassword] = useState(false);
  const unread = useUnreadInquiries();

  useAdminRealtime();
  useLeaveGuard();
  useShortcuts({
    openPalette: () => setPalette(true),
    openHelp: () => setHelp(true),
    toggleSidebar: () => setPrefs({ sidebarCollapsed: !sidebarCollapsed }),
  });

  const badges = { '/admin/inquiries': unread.data ?? 0 };
  const openShortcuts = useCallback(() => setHelp(true), []);

  return (
    <div className="flex min-h-svh">
      <Sidebar collapsed={sidebarCollapsed} badges={badges} />
      <MobileNav open={menu} onClose={() => setMenu(false)} badges={badges} />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          onOpenMenu={() => setMenu(true)}
          onSearch={() => setPalette(true)}
          onShortcuts={openShortcuts}
          onPassword={() => setPassword(true)}
        />
        {online ? null : (
          <div
            role="status"
            className="border-a-border bg-a-warning-soft text-a-warning flex items-center gap-2 border-b px-4 py-2 text-[0.8125rem] lg:px-6"
          >
            <WifiOff aria-hidden="true" className="size-4 shrink-0" />
            You are offline. What is on screen stays, but nothing can be saved until the connection
            is back.
          </div>
        )}
        <main
          id="admin-main"
          tabIndex={-1}
          className="flex-1 px-4 py-6 outline-none sm:px-6 lg:px-8"
        >
          <div className="mx-auto w-full max-w-[100rem]">
            <Suspense fallback={<Skeleton className="h-[60vh]" />}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>

      <CommandPalette
        open={palette}
        onClose={() => setPalette(false)}
        onShortcuts={openShortcuts}
      />
      <ShortcutsDialog open={help} onClose={() => setHelp(false)} />
      <Dialog
        open={password}
        onClose={() => setPassword(false)}
        title="Set a password"
        description={`For ${user.email}. You can keep signing in with email links too.`}
        size="sm"
      >
        <PasswordForm onDone={() => setPassword(false)} />
      </Dialog>
    </div>
  );
}
