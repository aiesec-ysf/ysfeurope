import { ArrowRight, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { NavLink } from 'react-router';
import { Button } from '@/components/Button';
import { Logo } from '@/components/Logo';
import { useCta, useNavLinks, useT } from '@/features/content/useT';
import { cn } from '@/lib/cn';
import { isInternalLink, linkProps } from '@/lib/links';

interface MobileMenuProps {
  open: boolean;
  onClose: () => void;
  registrationOpen: boolean;
}

/** Full-height menu panel for phones and tablets, built on a modal <dialog> (focus trap + Esc). */
export function MobileMenu({ open, onClose, registrationOpen }: MobileMenuProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const t = useT();
  const links = useNavLinks('main');
  const register = useCta('register');
  const partnerWithUs = useCta('partner_with_us');

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const itemClass = (isActive: boolean) =>
    cn(
      'flex min-h-14 items-center justify-between text-xl font-semibold',
      isActive && 'text-primary-dark',
    );
  const arrow = <ArrowRight aria-hidden="true" className="size-5 text-primary" />;

  return (
    // Backdrop click closes the menu; keyboard users have Esc and the close button.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={ref}
      id="mobile-menu"
      aria-label={t('a11y.main_nav')}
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
          <span className="sr-only">{t('header.close_menu')}</span>
        </button>
      </div>
      <nav aria-label={t('a11y.main_nav')} className="px-4 pb-10 sm:px-6">
        <ul className="divide-y divide-line border-y border-line">
          {links.map((link) => (
            <li key={link.id}>
              {isInternalLink(link.href) ? (
                <NavLink
                  to={link.href}
                  end={link.href === '/'}
                  onClick={onClose}
                  className={({ isActive }) => itemClass(isActive)}
                >
                  {link.label}
                  {arrow}
                </NavLink>
              ) : (
                <a
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={itemClass(false)}
                >
                  {link.label}
                  {arrow}
                </a>
              )}
            </li>
          ))}
        </ul>
        <div className="mt-8 grid gap-3">
          {registrationOpen ? (
            <Button {...linkProps(register.href)} size="lg" onClick={onClose}>
              {register.label}
            </Button>
          ) : null}
          <Button {...linkProps(partnerWithUs.href)} variant="dark" size="lg" onClick={onClose}>
            {partnerWithUs.label}
          </Button>
        </div>
      </nav>
    </dialog>
  );
}
