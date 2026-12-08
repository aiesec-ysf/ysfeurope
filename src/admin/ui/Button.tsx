import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { Link } from 'react-router';
import { cn } from '@/lib/cn';
import {
  adminButton,
  buttonBase,
  buttonVariants,
  type AdminButtonSize,
  type AdminButtonVariant,
} from './buttonStyles';

interface ButtonProps extends ComponentPropsWithoutRef<'button'> {
  variant?: AdminButtonVariant;
  size?: AdminButtonSize;
  icon?: ReactNode;
}

/** The admin's button: primary (one per screen), secondary, ghost or danger. */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant, size, icon, className, children, type = 'button', ...rest },
  ref,
) {
  return (
    <button ref={ref} type={type} className={adminButton(variant, size, className)} {...rest}>
      {icon}
      {children}
    </button>
  );
});

interface IconButtonProps extends ComponentPropsWithoutRef<'button'> {
  /** Says what the button does: it has no visible text. */
  label: string;
  size?: AdminButtonSize;
}

/** A square button with only an icon; `label` names it for everyone (tooltip and screen readers). */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, size = 'md', className, children, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        buttonBase,
        buttonVariants.ghost,
        size === 'sm' ? 'size-8' : 'size-9',
        '[&_svg]:size-[18px]',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
});

interface ButtonLinkProps extends Omit<ComponentPropsWithoutRef<typeof Link>, 'className'> {
  variant?: AdminButtonVariant;
  size?: AdminButtonSize;
  className?: string;
  icon?: ReactNode;
}

export function ButtonLink({ variant, size, className, icon, children, ...rest }: ButtonLinkProps) {
  return (
    <Link className={adminButton(variant, size, className)} {...rest}>
      {icon}
      {children}
    </Link>
  );
}
