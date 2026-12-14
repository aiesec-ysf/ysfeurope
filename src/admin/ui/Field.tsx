import { forwardRef, useId, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export const inputClass =
  'h-10 w-full rounded-md border border-a-border bg-a-surface px-3 text-[0.9375rem] text-a-text placeholder:text-a-faint transition-colors duration-150 outline-none focus:border-a-accent focus:ring-2 focus:ring-a-accent/25 disabled:opacity-60 aria-[invalid=true]:border-a-danger';

interface TextFieldProps extends ComponentPropsWithoutRef<'input'> {
  label: string;
  hint?: ReactNode;
  error?: string;
}

/** A labelled input with its hint and error tied to it. */
export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, hint, error, className, id, ...rest },
  ref,
) {
  const ownId = useId();
  const inputId = id ?? ownId;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  return (
    <div className={className}>
      <label htmlFor={inputId} className="text-a-text mb-1.5 block font-medium">
        {label}
      </label>
      <input
        ref={ref}
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={cn(hint ? hintId : undefined, error ? errorId : undefined) || undefined}
        className={inputClass}
        {...rest}
      />
      {hint ? (
        <p id={hintId} className="text-a-muted mt-1.5 text-[0.8125rem]">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="text-a-danger mt-1.5 text-[0.8125rem] font-medium">
          {error}
        </p>
      ) : null}
    </div>
  );
});
