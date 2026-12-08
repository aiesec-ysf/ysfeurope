import { cn } from '@/lib/cn';

export type AdminButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type AdminButtonSize = 'sm' | 'md';

export const buttonBase =
  'inline-flex shrink-0 items-center justify-center gap-2 rounded-md font-medium whitespace-nowrap transition-colors duration-150 select-none disabled:pointer-events-none disabled:opacity-50';

export const buttonVariants: Record<AdminButtonVariant, string> = {
  primary: 'bg-a-accent text-white hover:bg-a-accent-hover',
  secondary: 'border border-a-border bg-a-surface text-a-text hover:bg-a-hover',
  ghost: 'text-a-muted hover:bg-a-hover hover:text-a-text',
  danger: 'bg-a-danger text-white hover:opacity-90',
};

const sizes: Record<AdminButtonSize, string> = {
  sm: 'h-8 px-2.5 text-[0.8125rem]',
  md: 'h-9 px-3.5 text-sm',
};

export function adminButton(
  variant: AdminButtonVariant = 'secondary',
  size: AdminButtonSize = 'md',
  className?: string,
) {
  return cn(buttonBase, buttonVariants[variant], sizes[size], className);
}
