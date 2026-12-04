import { cn } from '@/lib/cn';

export type ButtonVariant =
  'primary' | 'secondary' | 'inverse' | 'dark' | 'outline-light' | 'ghost';
export type ButtonSize = 'md' | 'lg';

const base =
  'inline-flex items-center justify-center gap-2 rounded-btn font-semibold uppercase tracking-button whitespace-nowrap select-none transition-[background-color,color,border-color,transform] duration-200 ease-soft disabled:pointer-events-none disabled:opacity-60';

const sizes: Record<ButtonSize, string> = {
  md: 'min-h-11 px-5 py-2.5 text-[0.8125rem]',
  lg: 'min-h-13 px-7 py-3.5 text-sm',
};

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-white hover:bg-primary-dark active:translate-y-px',
  secondary: 'border-2 border-primary text-primary hover:bg-primary hover:text-white',
  inverse: 'bg-white text-primary-dark hover:bg-primary-tint active:translate-y-px',
  dark: 'bg-ink text-white hover:bg-ink/80 active:translate-y-px',
  'outline-light':
    'border-2 border-white/70 text-white hover:border-white hover:bg-white hover:text-ink',
  ghost: 'text-primary underline-offset-4 hover:text-primary-dark hover:underline',
};

// Ghost buttons are text links: no padding, but still a 44px-high touch target.
const ghostSize = 'min-h-11 py-1 text-[0.8125rem]';

/**
 * Button styles, also usable on elements that aren't <Button> (e.g. form submits).
 * Never pass classes that change `display` or padding here: they would clash with these
 * (no class merging). Wrap the button in an element instead.
 */
export function buttonClasses(
  variant: ButtonVariant = 'primary',
  size: ButtonSize = 'md',
  className?: string,
): string {
  return cn(base, variant === 'ghost' ? ghostSize : sizes[size], variants[variant], className);
}
