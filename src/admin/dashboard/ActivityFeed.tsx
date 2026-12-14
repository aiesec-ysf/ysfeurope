import { Inbox, Pencil, UserPlus } from 'lucide-react';
import { Link } from 'react-router';
import { useTeam } from '../data/team';
import { describeError } from '../lib/errors';
import { timeAgo } from '../lib/format';
import { Card, CardHeader } from '../ui/Card';
import { Skeleton } from '../ui/Skeleton';
import { StateMessage } from '../ui/StateMessage';
import { useActivity, type ActivityRow } from './queries';

const ICONS = { registration: UserPlus, inquiry: Inbox, change: Pencil } as const;

type Team = Map<string, { name: string }> | undefined;

/**
 * The line of a change: "Anna edited a speaker" when we know who did it, "A speaker was edited"
 * (in the database) when it was made outside the admin, by a script or in Supabase itself.
 */
function describe(row: ActivityRow, team: Team): { title: string; detail?: string } {
  if (row.kind !== 'change') return { title: row.title, detail: row.detail };
  const name = row.by ? team?.get(row.by)?.name : undefined;
  const thing = row.thing ?? 'content';
  if (name) return { title: `${name} ${row.verb} ${thing}`, detail: row.detail };
  const plural = thing.startsWith('the ') && thing.endsWith('s');
  const subject = thing.charAt(0).toUpperCase() + thing.slice(1);
  return {
    title: `${subject} ${plural ? 'were' : 'was'} ${row.verb}`,
    detail: [row.detail, row.by ? undefined : 'in the database'].filter(Boolean).join(' · '),
  };
}

/** The latest registrations, inquiries and content changes, live. */
export function ActivityFeed() {
  const activity = useActivity();
  const team = useTeam();

  return (
    <Card>
      <CardHeader
        title="Recent activity"
        description="Registrations, inquiries and content changes."
      />
      <div className="px-2 pt-2 pb-2 sm:px-3">
        {activity.isPending ? (
          <ul className="space-y-1 p-2">
            {Array.from({ length: 5 }, (_, index) => (
              <li key={index} className="flex items-center gap-3 py-1.5">
                <Skeleton className="size-8 rounded-full" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3.5 w-3/5" />
                  <Skeleton className="h-3 w-1/4" />
                </div>
              </li>
            ))}
          </ul>
        ) : activity.isError ? (
          <StateMessage
            tone="error"
            title="The activity could not load"
            description={describeError(activity.error)}
            onRetry={() => void activity.refetch()}
          />
        ) : activity.data.length === 0 ? (
          <StateMessage
            title="Nothing has happened yet"
            description="New registrations, inquiries and edits will show up here as they happen."
          />
        ) : (
          <ul>
            {activity.data.map((row) => {
              const Icon = ICONS[row.kind];
              const { title, detail } = describe(row, team.data);
              const content = (
                <>
                  <span className="bg-a-hover text-a-muted flex size-8 shrink-0 items-center justify-center rounded-full">
                    <Icon aria-hidden="true" className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="text-a-text block truncate">{title}</span>
                    {detail ? (
                      <span className="text-a-muted block truncate text-[0.8125rem]">{detail}</span>
                    ) : null}
                  </span>
                  <time dateTime={row.at} className="text-a-faint shrink-0 text-[0.8125rem]">
                    {timeAgo(row.at)}
                  </time>
                </>
              );
              return (
                <li key={row.key}>
                  {row.to ? (
                    <Link
                      to={row.to}
                      className="hover:bg-a-hover flex items-center gap-3 rounded-md px-2 py-2"
                    >
                      {content}
                    </Link>
                  ) : (
                    <div className="flex items-center gap-3 px-2 py-2">{content}</div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Card>
  );
}
