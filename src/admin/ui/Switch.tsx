import { cn } from '@/lib/cn';

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Visible label, next to the switch. */
  label: string;
  /** Hides the label visually (it still names the switch). */
  hideLabel?: boolean;
  description?: string;
  disabled?: boolean;
  /** Why it is disabled, shown as its tooltip. */
  disabledReason?: string;
}

/** An on/off setting that applies at once. */
export function Switch({
  checked,
  onChange,
  label,
  hideLabel = false,
  description,
  disabled = false,
  disabledReason,
}: SwitchProps) {
  return (
    <label
      className={cn(
        'flex items-start justify-between gap-4',
        disabled ? 'cursor-not-allowed' : 'cursor-pointer',
      )}
      title={disabled ? disabledReason : undefined}
    >
      <span className={cn('min-w-0', hideLabel && 'sr-only')}>
        <span className="text-a-text block font-medium">{label}</span>
        {description ? (
          <span className="text-a-muted mt-0.5 block text-[0.8125rem]">{description}</span>
        ) : null}
      </span>
      <span className="relative inline-flex shrink-0 items-center">
        <input
          type="checkbox"
          role="switch"
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange(event.target.checked)}
          className="peer absolute inset-0 size-full cursor-[inherit] opacity-0"
        />
        <span
          aria-hidden="true"
          className={cn(
            'peer-focus-visible:ring-a-accent peer-focus-visible:ring-offset-a-surface h-6 w-10 rounded-full transition-colors duration-150 peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2',
            checked ? 'bg-a-accent' : 'bg-a-border',
            disabled && 'opacity-50',
          )}
        />
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute left-1 size-4 rounded-full bg-white shadow transition-transform duration-150',
            checked && 'translate-x-4',
          )}
        />
      </span>
    </label>
  );
}
