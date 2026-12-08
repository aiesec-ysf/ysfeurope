import { X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { AdminLogo } from '../ui/AdminLogo';
import { IconButton } from '../ui/Button';
import { NavList } from './Sidebar';

interface MobileNavProps {
  open: boolean;
  onClose: () => void;
  badges?: Partial<Record<string, number>>;
}

/** The sidebar on phones and tablets: a drawer from the left (Esc or a tap outside closes it). */
export function MobileNav({ open, onClose, badges }: MobileNavProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    // Only clicks on the backdrop itself close it; keyboard users have Esc and the close button.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={ref}
      aria-label="Menu"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="border-a-border bg-a-surface text-a-text m-0 h-svh max-h-none w-72 max-w-[85vw] border-r p-0 backdrop:bg-black/40 motion-safe:open:animate-[admin-fade-in_150ms_ease-out] lg:hidden"
    >
      {open ? (
        <div className="flex h-full flex-col">
          <div className="flex h-14 shrink-0 items-center justify-between px-4">
            <AdminLogo className="h-8" />
            <IconButton label="Close the menu" onClick={onClose}>
              <X aria-hidden="true" />
            </IconButton>
          </div>
          <div className="min-h-0 flex-1 [scrollbar-width:thin] overflow-y-auto px-3 pb-6">
            <NavList badges={badges} onNavigate={onClose} />
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
