import { Dialog } from '../ui/Dialog';
import { Kbd } from '../ui/Kbd';
import { SHORTCUTS } from './shortcuts';

/** The "?" cheat sheet. */
export function ShortcutsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} title="Keyboard shortcuts" size="md">
      <div className="grid gap-6 sm:grid-cols-2">
        {SHORTCUTS.map((section) => (
          <section key={section.group}>
            <h3 className="text-a-faint mb-2 text-[0.6875rem] font-semibold tracking-wider uppercase">
              {section.group}
            </h3>
            <dl className="space-y-2">
              {section.items.map((shortcut) => (
                <div key={shortcut.label} className="flex items-center justify-between gap-3">
                  <dt className="text-a-text">{shortcut.label}</dt>
                  <dd className="flex shrink-0 gap-1">
                    {shortcut.keys.map((key) => (
                      <Kbd key={key}>{key}</Kbd>
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </Dialog>
  );
}
