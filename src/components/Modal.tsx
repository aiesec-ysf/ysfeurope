import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { useT } from '@/features/content/useT';
import { cn } from '@/lib/cn';

const widths = {
  md: 'max-w-lg',
  lg: 'max-w-3xl',
  xl: 'max-w-5xl',
} as const;

interface ModalProps {
  open: boolean;
  onClose: () => void;
  /** The dialog's heading, shown above the content… */
  title?: string;
  /** …or the id of a heading inside `children` that names the dialog (no title row then). */
  labelledBy?: string;
  /** Keep the title for screen readers only. */
  hideTitle?: boolean;
  size?: keyof typeof widths;
  children: ReactNode;
  className?: string;
}

/**
 * Accessible modal on the native <dialog> element: focus moves into it and back to the
 * trigger, Esc closes it, the rest of the page is inert. Clicking the backdrop also closes it.
 */
export function Modal({
  open,
  onClose,
  title,
  labelledBy,
  hideTitle = false,
  size = 'md',
  children,
  className,
}: ModalProps) {
  const t = useT();
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const ownTitle = !labelledBy && title !== undefined;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const closeButton = (className?: string) => (
    <button
      type="button"
      onClick={onClose}
      aria-label={t('common.close')}
      className={cn(
        'inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-white/90 text-ink transition-colors hover:bg-surface-alt',
        className,
      )}
    >
      <X aria-hidden="true" className="size-5" />
    </button>
  );

  return (
    // The click handler only catches clicks on the backdrop; keyboard users close with Esc
    // (native to <dialog>) or the close button.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={ref}
      aria-labelledby={labelledBy ?? titleId}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className={cn(
        'm-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-y-auto rounded-card bg-white p-0 text-ink shadow-card',
        widths[size],
        className,
      )}
    >
      {open ? (
        <div className="relative p-6 sm:p-8">
          {ownTitle ? (
            <div
              className={cn(
                'flex items-start justify-between gap-4',
                hideTitle && 'absolute top-4 right-4 z-10',
              )}
            >
              <h2 id={titleId} className={cn('text-h3', hideTitle && 'sr-only')}>
                {title}
              </h2>
              {closeButton('-m-2')}
            </div>
          ) : (
            closeButton('absolute top-3 right-3 z-10')
          )}
          {children}
        </div>
      ) : null}
    </dialog>
  );
}
