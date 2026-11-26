import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { Link } from 'react-router';
import { buttonClasses, type ButtonSize, type ButtonVariant } from './buttonClasses';

interface CommonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: ReactNode;
  /** Icon shown after the label. */
  icon?: ReactNode;
}

type LinkProps = CommonProps & { to: string; href?: undefined } & Omit<
    ComponentPropsWithoutRef<typeof Link>,
    'className' | 'children' | 'to'
  >;
type AnchorProps = CommonProps & { href: string; to?: undefined } & Omit<
    ComponentPropsWithoutRef<'a'>,
    'className' | 'children' | 'href'
  >;
type NativeButtonProps = CommonProps & { to?: undefined; href?: undefined } & Omit<
    ComponentPropsWithoutRef<'button'>,
    'className' | 'children'
  >;

export type ButtonProps = LinkProps | AnchorProps | NativeButtonProps;

/** Uppercase, letter-spaced button. Renders a router link (`to`), an external link (`href`) or a <button>. */
export function Button(props: ButtonProps) {
  if (props.to !== undefined) {
    const { variant, size, className, children, icon, to, ...rest } = props;
    return (
      <Link to={to} className={buttonClasses(variant, size, className)} {...rest}>
        {children}
        {icon}
      </Link>
    );
  }
  if (props.href !== undefined) {
    const { variant, size, className, children, icon, href, ...rest } = props;
    return (
      <a href={href} className={buttonClasses(variant, size, className)} {...rest}>
        {children}
        {icon}
      </a>
    );
  }
  const { variant, size, className, children, icon, type = 'button', ...rest } = props;
  return (
    <button type={type} className={buttonClasses(variant, size, className)} {...rest}>
      {children}
      {icon}
    </button>
  );
}
