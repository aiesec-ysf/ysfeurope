import { useState } from 'react';
import { useStore } from '../lib/store';
import { Button } from './Button';
import { confirmStore } from './confirm';
import { Dialog } from './Dialog';
import { TextField } from './Field';

/** Shows the questions asked with confirmAction(). */
export function ConfirmHost() {
  const pending = useStore(confirmStore);
  const [typed, setTyped] = useState('');
  const finish = (ok: boolean) => {
    pending?.resolve(ok);
    confirmStore.set(null);
    setTyped('');
  };
  const word = pending?.typeToConfirm;
  const blocked = Boolean(word) && typed.trim().toLowerCase() !== word?.toLowerCase();

  return (
    <Dialog
      open={Boolean(pending)}
      onClose={() => finish(false)}
      title={pending?.title ?? ''}
      description={pending?.description}
      size="sm"
      footer={
        <>
          <Button onClick={() => finish(false)}>{pending?.cancelLabel ?? 'Cancel'}</Button>
          <Button
            variant={pending?.tone === 'primary' ? 'primary' : 'danger'}
            disabled={blocked}
            onClick={() => finish(true)}
          >
            {pending?.confirmLabel ?? 'Confirm'}
          </Button>
        </>
      }
    >
      {word ? (
        <TextField
          label={`Type “${word}” to confirm`}
          value={typed}
          autoComplete="off"
          onChange={(event) => setTyped(event.target.value)}
        />
      ) : null}
    </Dialog>
  );
}
