import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { IconButton } from './Button';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  /** A line under the title. */
  meta?: ReactNode;
  /** Buttons beside the close button. */
  actions?: ReactNode;
  children: ReactNode;
  /** Plain-text name for the dialog when the title is not text. */
  label?: string;
}

/**
 * A panel that slides in from the right (details of one registration or inquiry), on the
 * native <dialog>: Esc and a click beside it close it, and the page behind is inert.
 */
export function Sheet({ open, onClose, title, meta, actions, children, label }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={ref}
      aria-labelledby={label ? undefined : titleId}
      aria-label={label}
      onClose={onClose}
      // Esc asks the screen first (it may have unsaved changes).
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="border-a-border bg-a-surface text-a-text shadow-a-pop m-0 ml-auto h-dvh max-h-none w-full max-w-xl overflow-hidden border-l p-0 backdrop:bg-black/30 motion-safe:animate-[admin-fade-in_150ms_ease-out]"
    >
      {open ? (
        <div className="flex h-full flex-col">
          <div className="border-a-border flex items-start gap-3 border-b px-5 py-4">
            <div className="min-w-0 flex-1">
              <h2 id={titleId} className="truncate text-base font-semibold">
                {title}
              </h2>
              {meta ? <div className="text-a-muted mt-0.5 text-[0.8125rem]">{meta}</div> : null}
            </div>
            {actions}
            <IconButton label="Close" size="sm" onClick={onClose}>
              <X aria-hidden="true" />
            </IconButton>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        </div>
      ) : null}
    </dialog>
  );
}
