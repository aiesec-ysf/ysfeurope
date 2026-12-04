import { Menu } from 'lucide-react';
import { useState, useSyncExternalStore } from 'react';
import { Link, NavLink } from 'react-router';
import { Button } from '@/components/Button';
import { Container } from '@/components/Container';
import { Logo } from '@/components/Logo';
import { SITE_NAME } from '@/content/seo';
import { CTA, NAV_LINKS, UI } from '@/content/ui';
import { useEventSettings } from '@/features/settings/useEventSettings';
import { cn } from '@/lib/cn';
import { MobileMenu } from './MobileMenu';

const subscribeToScroll = (onChange: () => void) => {
  window.addEventListener('scroll', onChange, { passive: true });
  return () => window.removeEventListener('scroll', onChange);
};
const isScrolled = () => window.scrollY > 24;
const isScrolledOnServer = () => false;

/** Sticky header: transparent over the hero, solid white once the page scrolls. */
export function Header() {
  const scrolled = useSyncExternalStore(subscribeToScroll, isScrolled, isScrolledOnServer);
  const [menuOpen, setMenuOpen] = useState(false);
  const { data: settings } = useEventSettings();
  const registrationOpen = settings?.registration_open ?? true;
  const solid = scrolled;

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow,color] duration-300 ease-soft',
        solid
          ? 'bg-white text-ink shadow-[0_1px_0_var(--color-line)]'
          : 'bg-transparent text-white on-dark',
      )}
    >
      <Container className="flex h-header items-center justify-between gap-6">
        <Link to="/" className="-my-2 shrink-0 py-2" aria-label={`${SITE_NAME}, home`}>
          {/* Both tones use the same file, so scrolling crossfades them without a new download. */}
          <span className="relative block">
            <Logo
              alt=""
              className={cn('transition-opacity duration-300 ease-soft', !solid && 'opacity-0')}
            />
            <Logo
              alt=""
              tone="white"
              className={cn(
                'absolute top-0 left-0 transition-opacity duration-300 ease-soft',
                solid && 'opacity-0',
              )}
            />
          </span>
        </Link>

        <nav aria-label={UI.mainNav} className="hidden lg:block">
          <ul className="flex items-center gap-1 xl:gap-3">
            {NAV_LINKS.map((link) => (
              <li key={link.to}>
                <NavLink
                  to={link.to}
                  end={link.to === '/'}
                  className={({ isActive }) =>
                    cn(
                      'relative inline-flex min-h-11 items-center px-3 text-[0.9375rem] font-medium transition-colors',
                      'after:absolute after:inset-x-3 after:bottom-1.5 after:h-0.5 after:rounded-full after:transition-transform after:duration-200',
                      isActive ? 'after:scale-x-100' : 'after:scale-x-0 hover:after:scale-x-100',
                      solid
                        ? 'after:bg-primary hover:text-primary-dark'
                        : 'after:bg-white hover:text-white',
                      solid && isActive && 'text-primary-dark',
                    )
                  }
                >
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          {/*
            The wrapper controls visibility: a `hidden` class on a button itself would clash
            with the button's own `inline-flex`. Phones get both buttons in the menu.
          */}
          <div className="hidden items-center gap-2 sm:flex">
            {/* For companies. It contrasts with Register: white over the hero, ink once solid. */}
            <Button to={CTA.partnerWithUs.to} variant={solid ? 'dark' : 'inverse'}>
              {CTA.partnerWithUs.label}
            </Button>
            {registrationOpen ? <Button to="/register">{UI.registerShort}</Button> : null}
          </div>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            className="-mr-2 inline-flex size-11 items-center justify-center rounded-btn lg:hidden"
          >
            <Menu aria-hidden="true" className="size-6" />
            <span className="sr-only">{UI.openMenu}</span>
          </button>
        </div>
      </Container>

      <MobileMenu
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        registrationOpen={registrationOpen}
      />
    </header>
  );
}
