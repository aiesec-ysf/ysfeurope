import { History, RotateCcw } from 'lucide-react';
import { useTeam } from '../data/team';
import { formatDateTime, timeAgo } from '../lib/format';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { Skeleton } from '../ui/Skeleton';
import { StateMessage } from '../ui/StateMessage';
import { changedFields, useHistory } from './api';
import type { FieldDef, Row } from './types';

interface HistoryDialogProps {
  open: boolean;
  onClose: () => void;
  table: string;
  rowId: string | null;
  fields: FieldDef[];
  /** Loads a version's values into the editor (saved only when the person saves). */
  onRestore: (values: Row) => void;
}

/** Every saved version of one item: who, when, what changed, and a way back to it. */
export function HistoryDialog({
  open,
  onClose,
  table,
  rowId,
  fields,
  onRestore,
}: HistoryDialogProps) {
  const history = useHistory(table, rowId, open);
  const team = useTeam();

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Version history"
      description="Restoring a version puts its text back in the editor. Nothing changes on the site until you save."
      size="lg"
    >
      {history.isPending ? (
        <div className="space-y-2">
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
        </div>
      ) : history.isError ? (
        <StateMessage
          tone="error"
          title="The history could not be loaded"
          onRetry={() => void history.refetch()}
        />
      ) : !history.data.length ? (
        <StateMessage
          title="No saved versions yet"
          description="Versions are kept from the moment this item is first saved."
        />
      ) : (
        <ol className="divide-a-border max-h-[60vh] divide-y overflow-y-auto">
          {history.data.map((entry, index) => {
            const who = entry.changed_by
              ? (team.data?.get(entry.changed_by)?.name ?? 'A former team member')
              : '';
            const changed = changedFields(entry, fields);
            const verb =
              entry.action === 'insert'
                ? 'created'
                : entry.action === 'delete'
                  ? 'deleted'
                  : 'changed';
            const snapshot = entry.new_data;
            return (
              <li key={entry.id} className="flex items-start gap-3 py-3">
                <History aria-hidden="true" className="text-a-faint mt-0.5 size-4 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p>
                    {entry.changed_by ? (
                      <>
                        <span className="font-medium">{who}</span> {verb} it
                      </>
                    ) : (
                      `${verb.charAt(0).toUpperCase()}${verb.slice(1)} directly in the database`
                    )}
                    <span className="text-a-muted"> · {timeAgo(entry.changed_at)}</span>
                  </p>
                  <p className="text-a-muted text-[0.8125rem]">
                    {formatDateTime(entry.changed_at)}
                    {entry.action === 'update' && changed.length ? ` · ${changed.join(', ')}` : ''}
                  </p>
                </div>
                {index === 0 ? (
                  <span className="text-a-faint shrink-0 py-1 text-[0.8125rem]">Current</span>
                ) : snapshot ? (
                  <Button
                    size="sm"
                    icon={<RotateCcw aria-hidden="true" />}
                    onClick={() => {
                      onRestore(snapshot);
                      onClose();
                    }}
                  >
                    Restore
                  </Button>
                ) : null}
              </li>
            );
          })}
        </ol>
      )}
    </Dialog>
  );
}
