import { useState, type FormEvent } from 'react';
import { supabase } from '@/lib/supabase';
import { Button } from '../ui/Button';
import { TextField } from '../ui/Field';
import { toast } from '../ui/toast';
import { authErrorMessage } from './messages';

const MIN_LENGTH = 10;

/** Sets the signed-in account's password (after a reset link, or from the account menu). */
export function PasswordForm({ onDone }: { onDone?: () => void }) {
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const tooShort = password.length > 0 && password.length < MIN_LENGTH;
  const mismatch = repeat.length > 0 && repeat !== password;

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (password.length < MIN_LENGTH || repeat !== password) {
      setProblem(
        password.length < MIN_LENGTH
          ? `Use at least ${MIN_LENGTH} characters.`
          : 'The two passwords are not the same.',
      );
      return;
    }
    setBusy(true);
    setProblem(null);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      setProblem(authErrorMessage(error));
      return;
    }
    toast.success('Password saved', {
      description: 'From now on you can also sign in with it.',
    });
    onDone?.();
  };

  return (
    <form className="space-y-4" noValidate onSubmit={(event) => void onSubmit(event)}>
      <TextField
        label="New password"
        type="password"
        autoComplete="new-password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        hint={`At least ${MIN_LENGTH} characters. A short sentence is easy to remember.`}
        error={tooShort ? `At least ${MIN_LENGTH} characters.` : undefined}
      />
      <TextField
        label="Repeat it"
        type="password"
        autoComplete="new-password"
        value={repeat}
        onChange={(event) => setRepeat(event.target.value)}
        error={mismatch ? 'Not the same as above.' : undefined}
      />
      {problem ? (
        <p role="alert" className="bg-a-danger-soft text-a-danger rounded-md p-3">
          {problem}
        </p>
      ) : null}
      <Button type="submit" variant="primary" disabled={busy}>
        {busy ? 'Saving…' : 'Save password'}
      </Button>
    </form>
  );
}
