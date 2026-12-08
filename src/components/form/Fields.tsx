import { AlertCircle } from 'lucide-react';
import { forwardRef, useId, type ComponentPropsWithoutRef, type ReactNode, type Ref } from 'react';
import { cn } from '@/lib/cn';

/*
 * Form controls for the public forms, built for React Hook Form's `register()` (they forward
 * the ref). Every control has a visible label, an optional hint and an error message tied to
 * it with aria-describedby; inputs are 16px so phones do not zoom in.
 */

const controlClass = (invalid: boolean) =>
  cn(
    'mt-2 block w-full rounded-btn border bg-white px-4 py-3 text-base text-ink transition-colors placeholder:text-muted/70',
    'focus-visible:border-primary',
    invalid ? 'border-danger' : 'border-line hover:border-primary/40',
  );

interface FieldFrameProps {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  optional?: string;
  className?: string;
  children: ReactNode;
}

/** Label, control, hint and error. `optional` is the word shown after the label. */
export function FieldFrame({
  id,
  label,
  hint,
  error,
  optional,
  className,
  children,
}: FieldFrameProps) {
  return (
    <div className={className}>
      <label htmlFor={id} className="text-sm font-semibold text-ink">
        {label}
        {optional ? <span className="ml-1.5 font-normal text-muted">({optional})</span> : null}
      </label>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className="mt-2 text-sm text-muted">
          {hint}
        </p>
      ) : null}
      {error ? <FieldError id={`${id}-error`}>{error}</FieldError> : null}
    </div>
  );
}

export function FieldError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} className="mt-2 flex items-start gap-1.5 text-sm font-medium text-danger">
      <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

const describedBy = (id: string, hint?: ReactNode, error?: string) =>
  [hint ? `${id}-hint` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined;

type Common = { label: ReactNode; hint?: ReactNode; error?: string; optional?: string };

export const TextField = forwardRef(function TextField(
  { label, hint, error, optional, className, ...input }: Common & ComponentPropsWithoutRef<'input'>,
  ref: Ref<HTMLInputElement>,
) {
  const id = useId();
  return (
    <FieldFrame
      id={id}
      label={label}
      hint={hint}
      error={error}
      optional={optional}
      className={className}
    >
      <input
        ref={ref}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={controlClass(Boolean(error))}
        {...input}
      />
    </FieldFrame>
  );
});

export const TextAreaField = forwardRef(function TextAreaField(
  {
    label,
    hint,
    error,
    optional,
    className,
    ...input
  }: Common & ComponentPropsWithoutRef<'textarea'>,
  ref: Ref<HTMLTextAreaElement>,
) {
  const id = useId();
  return (
    <FieldFrame
      id={id}
      label={label}
      hint={hint}
      error={error}
      optional={optional}
      className={className}
    >
      <textarea
        ref={ref}
        id={id}
        rows={3}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={cn(controlClass(Boolean(error)), 'min-h-24 resize-y')}
        {...input}
      />
    </FieldFrame>
  );
});

export const SelectField = forwardRef(function SelectField(
  {
    label,
    hint,
    error,
    optional,
    className,
    children,
    ...select
  }: Common & ComponentPropsWithoutRef<'select'>,
  ref: Ref<HTMLSelectElement>,
) {
  const id = useId();
  return (
    <FieldFrame
      id={id}
      label={label}
      hint={hint}
      error={error}
      optional={optional}
      className={className}
    >
      <select
        ref={ref}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={cn(
          controlClass(Boolean(error)),
          'appearance-none bg-[url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27%235b6170%27%20stroke-width%3D%272%27%3E%3Cpath%20d%3D%27m6%209%206%206%206-6%27/%3E%3C/svg%3E")] bg-[length:1.25rem] bg-[position:right_0.875rem_center] bg-no-repeat pr-11',
        )}
        {...select}
      >
        {children}
      </select>
    </FieldFrame>
  );
});

export interface ChoiceOption {
  value: string;
  label: string;
  hint?: string;
}

interface ChoiceGroupProps {
  legend: ReactNode;
  options: ChoiceOption[];
  error?: string;
  /** Two columns from sm (short labels) or one (labels with hints). */
  columns?: 1 | 2;
  className?: string;
  /** Spread `register(name)` here: every radio gets the same name and handlers. */
  inputProps: ComponentPropsWithoutRef<'input'> & { ref?: Ref<HTMLInputElement> };
}

/** Radio buttons drawn as cards; the checked card gets the brand ring. */
export function ChoiceGroup({
  legend,
  options,
  error,
  columns = 1,
  className,
  inputProps,
}: ChoiceGroupProps) {
  const id = useId();
  return (
    <fieldset
      className={className}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? `${id}-error` : undefined}
    >
      <legend className="text-sm font-semibold text-ink">{legend}</legend>
      <div className={cn('mt-2 grid gap-2', columns === 2 && 'sm:grid-cols-2')}>
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              'flex cursor-pointer items-start gap-3 rounded-btn border bg-white px-4 py-3 transition-colors',
              'hover:border-primary/40 has-[:checked]:border-primary has-[:checked]:bg-primary-tint/40',
              'has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary',
              error ? 'border-danger' : 'border-line',
            )}
          >
            <input
              type="radio"
              value={option.value}
              className="mt-1 size-4 shrink-0 accent-primary focus-visible:outline-none"
              {...inputProps}
            />
            <span>
              <span className="block font-medium text-ink">{option.label}</span>
              {option.hint ? (
                <span className="mt-0.5 block text-sm text-muted">{option.hint}</span>
              ) : null}
            </span>
          </label>
        ))}
      </div>
      {error ? <FieldError id={`${id}-error`}>{error}</FieldError> : null}
    </fieldset>
  );
}

export const CheckboxField = forwardRef(function CheckboxField(
  {
    label,
    error,
    className,
    ...input
  }: { label: ReactNode; error?: string } & ComponentPropsWithoutRef<'input'>,
  ref: Ref<HTMLInputElement>,
) {
  const id = useId();
  return (
    <div className={className}>
      <div className="flex items-start gap-3">
        <input
          ref={ref}
          id={id}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="mt-1 size-5 shrink-0 rounded accent-primary"
          {...input}
        />
        <label htmlFor={id} className="text-sm leading-relaxed text-ink">
          {label}
        </label>
      </div>
      {error ? <FieldError id={`${id}-error`}>{error}</FieldError> : null}
    </div>
  );
});

/**
 * A field that bots fill in and people never see. Its name looks tempting; a submission with
 * it filled in is accepted and silently dropped by the database.
 */
export const HoneypotField = forwardRef(function HoneypotField(
  props: ComponentPropsWithoutRef<'input'>,
  ref: Ref<HTMLInputElement>,
) {
  return (
    <div aria-hidden="true" className="absolute -left-[10000px] size-px overflow-hidden">
      <label>
        Website
        <input ref={ref} type="text" tabIndex={-1} autoComplete="off" {...props} />
      </label>
    </div>
  );
});

/** A message above the form: what went wrong, focused so screen readers announce it. */
export const FormAlert = forwardRef(function FormAlert(
  { children }: { children: ReactNode },
  ref: Ref<HTMLDivElement>,
) {
  return (
    <div
      ref={ref}
      role="alert"
      tabIndex={-1}
      className="flex items-start gap-3 rounded-btn border border-danger/30 bg-danger/5 px-4 py-3 text-sm font-medium text-danger outline-none"
    >
      <AlertCircle aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      <div>{children}</div>
    </div>
  );
});
