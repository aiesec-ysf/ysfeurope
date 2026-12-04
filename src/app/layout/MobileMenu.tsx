import { ArrowRight, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { NavLink } from 'react-router';
import { Button } from '@/components/Button';
import { Logo } from '@/components/Logo';
import { CTA, NAV_LINKS, UI } from '@/content/ui';
import { cn } from '@/lib/cn';

interface MobileMenuProps {
  open: boolean;
  onClose: () => void;
  registrationOpen: boolean;
}

/** Full-height menu panel for phones and tablets, built on a modal <dialog> (focus trap + Esc). */
export function MobileMenu({ open, onClose, registrationOpen }: MobileMenuProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    // Backdrop click closes the menu; keyboard users have Esc and the close button.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={ref}
      id="mobile-menu"
      aria-label={UI.mainNav}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="m-0 ml-auto h-dvh max-h-dvh w-full max-w-sm bg-white p-0 text-ink"
    >
      <div className="flex h-header items-center justify-between px-4 sm:px-6">
        <Logo />
        <button
          type="button"
          onClick={onClose}
          className="-mr-2 inline-flex size-11 items-center justify-center rounded-btn"
        >
          <X aria-hidden="true" className="size-6" />
          <span className="sr-only">{UI.closeMenu}</span>
        </button>
      </div>
      <nav aria-label={UI.mainNav} className="px-4 pb-10 sm:px-6">
        <ul className="divide-y divide-line border-y border-line">
          {NAV_LINKS.map((link) => (
            <li key={link.to}>
              <NavLink
                to={link.to}
                end={link.to === '/'}
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    'flex min-h-14 items-center justify-between text-xl font-semibold',
                    isActive && 'text-primary-dark',
                  )
                }
              >
                {link.label}
                <ArrowRight aria-hidden="true" className="size-5 text-primary" />
              </NavLink>
            </li>
          ))}
        </ul>
        <div className="mt-8 grid gap-3">
          {registrationOpen ? (
            <Button to={CTA.register.to} size="lg" onClick={onClose}>
              {CTA.register.label}
            </Button>
          ) : null}
          <Button to={CTA.partnerWithUs.to} variant="dark" size="lg" onClick={onClose}>
            {CTA.partnerWithUs.label}
          </Button>
        </div>
      </nav>
    </dialog>
  );
}
