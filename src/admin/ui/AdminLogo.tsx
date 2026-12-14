import { cn } from '@/lib/cn';
import { useResolvedTheme } from '../lib/prefs';

const BRAND = `${import.meta.env.BASE_URL}brand/`;

/** The YouthSpeak logo at admin sizes: purple on the light theme, white on the dark one. */
export function AdminLogo({ className, alt = 'YouthSpeak' }: { className?: string; alt?: string }) {
  const theme = useResolvedTheme();
  return (
    <img
      src={`${BRAND}youthspeak-logo-96.webp`}
      srcSet={`${BRAND}youthspeak-logo-96.webp 2x, ${BRAND}youthspeak-logo-144.webp 3x`}
      width={334}
      height={144}
      alt={alt}
      decoding="async"
      className={cn('block w-auto', theme === 'dark' && 'brightness-0 invert', className)}
    />
  );
}
