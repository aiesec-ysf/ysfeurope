import { cn } from '@/lib/cn';

/** Web copies of public/brand/youthspeak-logo.png, made by `npm run brand:assets`. */
const BRAND = `${import.meta.env.BASE_URL}brand/`;
const SRC = `${BRAND}youthspeak-logo-96.webp`;
const SRC_SET = `${BRAND}youthspeak-logo-96.webp 2x, ${BRAND}youthspeak-logo-144.webp 3x`;

interface LogoProps {
  /** Purple on light backgrounds, white on dark ones. The brief allows no other colours. */
  tone?: 'color' | 'white';
  /** Pass "" when a surrounding link already has an accessible name. */
  alt?: string;
  /** Extra classes such as position or opacity. The height is fixed: 44 px, 48 px from `sm`. */
  className?: string;
}

/** The official horizontal YouthSpeak logo. Never stretched: the width follows the height. */
export function Logo({ tone = 'color', alt = 'YouthSpeak', className }: LogoProps) {
  return (
    <img
      srcSet={SRC_SET}
      src={SRC}
      width={334}
      height={144}
      alt={alt}
      decoding="async"
      className={cn(
        'block h-11 w-auto sm:h-12',
        // brightness(0) turns the purple black, then invert(1) turns it white. The megaphone is
        // cut out of the bubble, so the background keeps showing through it.
        tone === 'white' && 'brightness-0 invert',
        className,
      )}
    />
  );
}
