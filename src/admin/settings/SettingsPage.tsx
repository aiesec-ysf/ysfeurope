import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, FileSearch, Save, ShieldAlert, Trash2, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/cn';
import { supabase } from '@/lib/supabase';
import { useStaff } from '../auth/context';
import { ConflictError, db, saveRow } from '../content/api';
import { FieldInput } from '../content/fields';
import type { CollectionDef, FieldDef, Row } from '../content/types';
import { imagesIn } from '../content/storage';
import { UploadsContext, useUploadCleanup } from '../content/uploads';
import { focusFirstError, isEmail, validate } from '../content/validate';
import { describeError, describeSaveError } from '../lib/errors';
import { download } from '../lib/export';
import { formatDateTime, timeAgo } from '../lib/format';
import { useSaveShortcut, useUnsaved } from '../lib/unsaved';
import { Button, IconButton } from '../ui/Button';
import { Card, PageHeader } from '../ui/Card';
import { confirmAction } from '../ui/confirm';
import { inputClass } from '../ui/Field';
import { SaveStatus, type SaveState } from '../ui/SaveStatus';
import { Skeleton } from '../ui/Skeleton';
import { StateMessage } from '../ui/StateMessage';
import { toast } from '../ui/toast';

const ZONES = Intl.supportedValuesOf('timeZone').filter(
  (zone) => zone.startsWith('Europe/') || zone === 'UTC',
);

const SECTIONS: { title: string; description?: string; fields: FieldDef[] }[] = [
  {
    title: 'The event',
    fields: [
      { name: 'event_name', label: 'Event name', type: 'text', max: 120, half: true },
      {
        name: 'site_name',
        label: 'Site name',
        type: 'text',
        required: true,
        max: 80,
        half: true,
        hint: 'In browser tabs and link previews.',
      },
      { name: 'starts_at', label: 'Starts', type: 'datetime', half: true },
      { name: 'ends_at', label: 'Ends', type: 'datetime', half: true },
      {
        name: 'timezone',
        label: 'Time zone',
        type: 'select',
        half: true,
        options: ZONES.map((zone) => ({ value: zone, label: zone.replace('_', ' ') })),
      },
      { name: 'city', label: 'City', type: 'text', max: 80, half: true },
      { name: 'venue_name', label: 'Venue', type: 'text', max: 120, half: true },
      { name: 'venue_address', label: 'Address', type: 'text', max: 200, half: true },
      { name: 'venue_map_url', label: 'Map link', type: 'url' },
    ],
  },
  {
    title: 'Registration',
    fields: [
      {
        name: 'registration_open',
        label: 'Registration is open',
        type: 'toggle',
        hint: 'When closed, the site shows the message below instead of the form.',
      },
      {
        name: 'capacity',
        label: 'Places',
        type: 'number',
        min: 1,
        max: 100000,
        half: true,
        hint: 'Empty: no limit.',
      },
      {
        name: 'waitlist_enabled',
        label: 'Waiting list when full',
        type: 'toggle',
        hint: 'Otherwise the form closes when every place is taken.',
      },
      { name: 'min_age', label: 'Youngest age', type: 'number', min: 0, max: 120, half: true },
      { name: 'max_age', label: 'Oldest age', type: 'number', min: 0, max: 120, half: true },
      {
        name: 'registration_closed_message',
        label: 'Message when closed',
        type: 'textarea',
        max: 400,
      },
    ],
  },
  {
    title: 'Hackathon',
    fields: [
      { name: 'hackathon_open', label: 'Hackathon sign-up is open', type: 'toggle' },
      {
        name: 'hackathon_closed_message',
        label: 'Message when closed',
        type: 'textarea',
        max: 400,
      },
    ],
  },
  {
    title: 'Announcement bar',
    description: 'A strip above the menu on every page.',
    fields: [
      { name: 'announcement_enabled', label: 'Show the announcement', type: 'toggle' },
      { name: 'announcement_text', label: 'Text', type: 'text', max: 200 },
      {
        name: 'announcement_link',
        label: 'Link',
        type: 'link',
        hint: 'Optional: a page of the site (/register) or a full address.',
      },
    ],
  },
  {
    title: 'Contact and social media',
    fields: [
      { name: 'contact_email', label: 'Contact email', type: 'email', half: true },
      {
        name: 'privacy_policy_url',
        label: 'Privacy policy link',
        type: 'link',
        half: true,
        hint: 'Usually /privacy.',
      },
      { name: 'instagram_url', label: 'Instagram', type: 'url', half: true },
      { name: 'linkedin_url', label: 'LinkedIn', type: 'url', half: true },
      { name: 'facebook_url', label: 'Facebook', type: 'url', half: true },
      { name: 'organisers', label: 'Organisers (footer)', type: 'organisers' },
    ],
  },
  {
    title: 'Search and sharing',
    fields: [
      {
        name: 'seo_description',
        label: 'Description for search engines',
        type: 'textarea',
        max: 300,
        hint: 'About 155 characters show in results. Pages can have their own (Pages → Search and link previews).',
      },
      {
        name: 'og_image',
        label: 'Default link preview image',
        type: 'image',
        image: { bucket: 'site', folder: 'pages/og', preset: 'photo', aspect: 1200 / 630 },
      },
    ],
  },
  {
    title: 'Cookie consent',
    fields: [
      {
        name: 'consent_reprompt_months',
        label: 'Ask again after (months)',
        type: 'number',
        min: 1,
        max: 24,
        hint: 'Visitors see the banner again after this long.',
      },
    ],
  },
];
const FIELDS = SECTIONS.flatMap((section) => section.fields);
const DEF: CollectionDef = {
  table: 'event_settings',
  title: 'Settings',
  singular: 'setting',
  description: '',
  primary: 'event_name',
  orderable: false,
  preview: () => '/',
  fields: FIELDS,
};

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function check(row: Row): Record<string, string> {
  const problems: Record<string, string> = {};
  if (row.starts_at && row.ends_at && String(row.ends_at) < String(row.starts_at))
    problems.ends_at = 'Ends before it starts.';
  if (Number(row.max_age) < Number(row.min_age)) problems.max_age = 'Lower than the youngest age.';
  return problems;
}

function EventSettings() {
  const queryClient = useQueryClient();
  const { isAdmin } = useStaff();
  const settings = useQuery({
    queryKey: ['admin', 'settings', 'full'],
    queryFn: async () => {
      const { data, error } = await db.from('event_settings').select('*').eq('id', 1).single();
      if (error) throw error;
      return data as Row;
    },
  });
  // Only the fields this person changed, on top of the latest settings; `origin` is the
  // version they started from, so a save after someone else's is noticed.
  const [changes, setChanges] = useState<Record<string, unknown>>({});
  const [origin, setOrigin] = useState<Row | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<SaveState>('idle');
  const base = settings.data;
  const value = base ? { ...base, ...changes } : undefined;
  const changed = FIELDS.filter(
    (field) =>
      field.name in changes &&
      JSON.stringify(changes[field.name] ?? null) !== JSON.stringify(origin?.[field.name] ?? null),
  );
  const dirty = changed.length > 0;
  useUnsaved('settings', dirty);
  const uploads = useUploadCleanup();

  const save = async (force = false) => {
    if (!value || !origin || !dirty || state === 'saving') return;
    const found = validate(FIELDS, value, check);
    setErrors(found);
    if (Object.keys(found).length) {
      focusFirstError(found);
      toast.error('Not saved yet', { description: 'Check the highlighted fields.' });
      return;
    }
    setState('saving');
    try {
      await saveRow({ ...DEF, fields: changed }, value, origin, { force });
      // A replaced or removed link-preview image is deleted (unless a page still uses it).
      uploads.settle(imagesIn(origin), imagesIn(value));
      setChanges({});
      setOrigin(null);
      setState('saved');
      await queryClient.invalidateQueries({ queryKey: ['admin', 'settings'] });
    } catch (error) {
      if (error instanceof ConflictError) {
        setState('idle');
        const ok = await confirmAction({
          title: 'Changed by someone else',
          description: `Someone saved the settings ${error.changedAt ? timeAgo(error.changedAt) : 'just now'}, after you opened this screen. Save yours anyway (theirs are replaced)?`,
          confirmLabel: 'Save mine',
          tone: 'primary',
        });
        if (ok) void save(true);
        return;
      }
      setState('error');
      toast.error('Not saved', { description: describeSaveError(error) });
    }
  };
  useSaveShortcut(() => void save());

  const bump = async () => {
    if (!base) return;
    const ok = await confirmAction({
      title: 'Ask every visitor again?',
      description: `The cookie policy version goes from ${String(base.consent_policy_version)} to ${Number(base.consent_policy_version) + 1}. Everyone sees the cookie banner again on their next visit. Do this after a real change to what the site stores.`,
      confirmLabel: 'Bump the version',
      tone: 'primary',
    });
    if (!ok) return;
    const { error } = await db
      .from('event_settings')
      .update({ consent_policy_version: Number(base.consent_policy_version) + 1 })
      .eq('id', 1);
    if (error) toast.error('Not changed', { description: describeError(error) });
    else
      toast.success(`Cookie policy is now version ${Number(base.consent_policy_version) + 1}`, {
        description: 'Visitors are asked again.',
      });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'settings'] });
  };

  if (settings.isPending) return <Skeleton className="h-96" />;
  if (settings.isError || !value)
    return (
      <StateMessage
        tone="error"
        title="The settings could not be loaded"
        onRetry={() => void settings.refetch()}
      />
    );

  return (
    <UploadsContext.Provider value={uploads.remember}>
      <div className="space-y-4">
        <div className="border-a-border bg-a-bg/90 sticky top-14 z-10 -mx-1 flex items-center justify-end gap-3 border-b px-1 py-2 backdrop-blur">
          {!isAdmin ? (
            <p className="text-a-muted mr-auto text-[0.8125rem]">
              Only admins can change these settings.
            </p>
          ) : null}
          <SaveStatus state={dirty ? 'dirty' : state} />
          <Button
            variant="primary"
            icon={<Save aria-hidden="true" />}
            disabled={!dirty || state === 'saving' || !isAdmin}
            onClick={() => void save()}
          >
            {state === 'saving' ? 'Saving…' : 'Save settings'}
          </Button>
        </div>
        {SECTIONS.map((section) => (
          <Card key={section.title} className="p-5">
            <h2 className="font-semibold">{section.title}</h2>
            {section.description ? (
              <p className="text-a-muted text-[0.8125rem]">{section.description}</p>
            ) : null}
            <div className="mt-4 grid gap-x-4 gap-y-5 sm:grid-cols-2">
              {section.fields.map((field) => (
                <FieldInput
                  key={field.name}
                  field={field}
                  value={value[field.name]}
                  zone={String(value.timezone ?? 'Europe/Brussels')}
                  disabled={!isAdmin}
                  error={errors[field.name]}
                  onChange={(next) => {
                    setOrigin((current) => current ?? base ?? null);
                    setChanges((current) => ({ ...current, [field.name]: next }));
                    setErrors(({ [field.name]: _gone, ...rest }) => rest);
                    setState((s) => (s === 'saved' || s === 'error' ? 'idle' : s));
                  }}
                />
              ))}
              {section.title === 'Cookie consent' ? (
                <div className="sm:col-span-2">
                  <p className="mb-2">
                    Cookie policy version <strong>{String(base?.consent_policy_version)}</strong>.
                    Choices made under an older version are asked again.
                  </p>
                  <Button disabled={!isAdmin || dirty} onClick={() => void bump()}>
                    Bump the policy version
                  </Button>
                  {dirty ? (
                    <span className="text-a-faint ml-2 text-[0.8125rem]">
                      Save your changes first.
                    </span>
                  ) : null}
                </div>
              ) : null}
            </div>
          </Card>
        ))}
      </div>
    </UploadsContext.Provider>
  );
}

interface Invite {
  email: string;
  role: 'admin' | 'editor';
  created_at: string;
  accepted_at: string | null;
}

function Team() {
  const queryClient = useQueryClient();
  const { user, isAdmin } = useStaff();
  const team = useQuery({
    queryKey: ['admin', 'team-list'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_team');
      if (error) throw error;
      return data;
    },
  });
  const invites = useQuery({
    queryKey: ['admin', 'invites'],
    enabled: isAdmin,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('admin_invites')
        .select('email, role, created_at, accepted_at')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as Invite[];
    },
  });
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'editor' | 'admin'>('editor');
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'team-list'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'team'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'invites'] });
  };

  const setMemberRole = async (id: string, name: string, next: 'admin' | 'editor' | null) => {
    if (next === null) {
      const ok = await confirmAction({
        title: `Remove ${name} from the team?`,
        description:
          'They can still sign in, but see nothing until someone gives them a role again.',
        confirmLabel: 'Remove access',
      });
      if (!ok) return;
    }
    const { error } = await supabase.from('profiles').update({ role: next }).eq('id', id);
    if (error) toast.error('Not changed', { description: describeError(error) });
    else
      toast.success(
        next
          ? `${name} is now ${next === 'admin' ? 'an admin' : 'an editor'}`
          : `${name} has no access any more`,
      );
    refresh();
  };

  const invite = async () => {
    const address = email.trim().toLowerCase();
    if (!isEmail(address)) {
      toast.error('Enter a valid email address');
      return;
    }
    const { error } = await supabase
      .from('admin_invites')
      .upsert({ email: address, role, invited_by: user.id }, { onConflict: 'email' });
    if (error) {
      toast.error('Not invited', { description: describeError(error) });
      return;
    }
    setEmail('');
    toast.success(`${address} is invited as ${role}`, {
      description:
        'Tell them to sign in at /admin with this email. Their role applies on their first sign-in.',
    });
    refresh();
  };

  const revoke = async (address: string) => {
    const { error } = await supabase.from('admin_invites').delete().eq('email', address);
    if (error) toast.error('Not removed', { description: describeError(error) });
    else toast.success('Invitation removed');
    refresh();
  };

  return (
    <Card className="p-5">
      <h2 className="font-semibold">Team and access</h2>
      <p className="text-a-muted text-[0.8125rem]">
        Admins can do everything; editors change content and handle registrations and inquiries, but
        not settings, roles or deletions.
      </p>
      {team.isPending ? (
        <Skeleton className="mt-4 h-24" />
      ) : team.isError ? (
        <StateMessage
          tone="error"
          title="The team could not be loaded"
          onRetry={() => void team.refetch()}
        />
      ) : (
        <ul className="divide-a-border mt-3 divide-y">
          {team.data.map((member) => (
            <li key={member.id} className="flex flex-wrap items-center gap-3 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">
                  {member.name || member.email}
                  {member.id === user.id ? (
                    <span className="text-a-muted font-normal"> (you)</span>
                  ) : null}
                </p>
                {member.name && member.name !== member.email ? (
                  <p className="text-a-muted truncate text-[0.8125rem]">{member.email}</p>
                ) : null}
              </div>
              {isAdmin && member.id !== user.id ? (
                <>
                  <select
                    aria-label={`Role of ${member.name || member.email}`}
                    value={member.role ?? ''}
                    onChange={(event) =>
                      void setMemberRole(
                        member.id,
                        member.name || member.email,
                        event.target.value as 'admin' | 'editor',
                      )
                    }
                    className={cn(inputClass, 'h-8 w-auto text-sm')}
                  >
                    <option value="editor">Editor</option>
                    <option value="admin">Admin</option>
                  </select>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-a-danger"
                    onClick={() => void setMemberRole(member.id, member.name || member.email, null)}
                  >
                    Remove
                  </Button>
                </>
              ) : (
                <span className="bg-a-hover rounded px-2 py-0.5 text-[0.8125rem]">
                  {member.role === 'admin' ? 'Admin' : 'Editor'}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      {isAdmin ? (
        <div className="border-a-border mt-4 border-t pt-4">
          <h3 className="font-medium">Invite someone</h3>
          <p className="text-a-muted mb-2 text-[0.8125rem]">
            Only invited addresses can get in. They sign in at /admin with an email link.
          </p>
          <form
            className="flex flex-wrap gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void invite();
            }}
          >
            <input
              type="email"
              aria-label="Email address to invite"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@example.org"
              className={cn(inputClass, 'h-9 max-w-xs')}
            />
            <select
              aria-label="Role"
              value={role}
              onChange={(event) => setRole(event.target.value as 'editor' | 'admin')}
              className={cn(inputClass, 'h-9 w-auto')}
            >
              <option value="editor">Editor</option>
              <option value="admin">Admin</option>
            </select>
            <Button type="submit" variant="primary" icon={<UserPlus aria-hidden="true" />}>
              Invite
            </Button>
          </form>
          {invites.data?.length ? (
            <ul className="mt-3 space-y-1 text-sm">
              {invites.data.map((item) => (
                <li key={item.email} className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate">
                    {item.email} · {item.role}
                    <span className="text-a-muted">
                      {' '}
                      ·{' '}
                      {item.accepted_at
                        ? `joined ${timeAgo(item.accepted_at)}`
                        : `invited ${timeAgo(item.created_at)}`}
                    </span>
                  </span>
                  {!item.accepted_at ? (
                    <IconButton
                      label={`Remove the invitation of ${item.email}`}
                      size="sm"
                      onClick={() => void revoke(item.email)}
                    >
                      <Trash2 aria-hidden="true" />
                    </IconButton>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </Card>
  );
}

interface PersonData {
  email: string;
  registrations: Record<string, unknown>[];
  partner_inquiries: Record<string, unknown>[];
  hackathon_applications: Record<string, unknown>[];
}

function PersonalData() {
  const { isAdmin } = useStaff();
  const [email, setEmail] = useState('');
  const [found, setFound] = useState<PersonData | null>(null);
  const [busy, setBusy] = useState(false);

  const lookUp = async () => {
    if (!isEmail(email.trim())) {
      toast.error('Enter a valid email address');
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.rpc('admin_person_data', { person_email: email.trim() });
    setBusy(false);
    if (error) toast.error('Not found', { description: describeError(error) });
    else setFound(data as unknown as PersonData);
  };

  const erase = async () => {
    if (!found) return;
    const ok = await confirmAction({
      title: `Delete everything about ${found.email}?`,
      description:
        'Their registrations, inquiries and applications are deleted for good. Download a copy first if they asked for one.',
      confirmLabel: 'Delete everything',
      typeToConfirm: 'delete',
    });
    if (!ok) return;
    const { data, error } = await supabase.rpc('admin_delete_person', {
      person_email: found.email,
    });
    if (error) {
      toast.error('Not deleted', { description: describeError(error) });
      return;
    }
    const counts = data as unknown as Record<string, number>;
    toast.success('Personal data deleted', {
      description: `${count(counts.registrations ?? 0, 'registration', 'registrations')}, ${count(counts.partner_inquiries ?? 0, 'inquiry', 'inquiries')}, ${count(counts.hackathon_applications ?? 0, 'application', 'applications')}.`,
    });
    setFound(null);
    setEmail('');
  };

  const total = found
    ? found.registrations.length +
      found.partner_inquiries.length +
      found.hackathon_applications.length
    : 0;

  return (
    <Card className="p-5">
      <h2 className="flex items-center gap-2 font-semibold">
        <ShieldAlert aria-hidden="true" className="size-4" /> Personal data requests
      </h2>
      <p className="text-a-muted text-[0.8125rem]">
        Under the GDPR, people may ask for a copy of their data or for its deletion. Find everything
        stored under an email address.
      </p>
      <form
        className="mt-3 flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          void lookUp();
        }}
      >
        <input
          type="email"
          aria-label="Email address"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="their@email.org"
          className={cn(inputClass, 'h-9 max-w-xs')}
        />
        <Button type="submit" icon={<FileSearch aria-hidden="true" />} disabled={busy}>
          {busy ? 'Looking…' : 'Find'}
        </Button>
      </form>
      {found ? (
        <div className="bg-a-bg mt-3 rounded-lg p-3">
          <p>
            {total
              ? `${count(found.registrations.length, 'registration', 'registrations')}, ${count(found.partner_inquiries.length, 'partnership inquiry', 'partnership inquiries')} and ${count(found.hackathon_applications.length, 'hackathon application', 'hackathon applications')} under ${found.email}.`
              : `Nothing is stored under ${found.email}.`}
          </p>
          {found.registrations[0] ? (
            <p className="text-a-muted text-[0.8125rem]">
              Latest registration:{' '}
              {formatDateTime(String(found.registrations.at(-1)?.created_at ?? ''))}
            </p>
          ) : null}
          {total ? (
            <div className="mt-2 flex flex-wrap gap-2">
              <Button
                size="sm"
                icon={<Download aria-hidden="true" />}
                onClick={() =>
                  download(
                    `personal-data-${found.email}.json`,
                    JSON.stringify(found, null, 2),
                    'application/json',
                  )
                }
              >
                Download a copy (JSON)
              </Button>
              {isAdmin ? (
                <Button
                  size="sm"
                  variant="danger"
                  icon={<Trash2 aria-hidden="true" />}
                  onClick={() => void erase()}
                >
                  Delete everything
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </Card>
  );
}

/** Event settings, the team and personal data requests. */
export default function SettingsPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="Settings"
        description="The event's details, registration, contact, sharing and cookie consent; the team; personal data requests."
      />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <EventSettings />
        <div className="space-y-5 xl:sticky xl:top-20">
          <Team />
          <PersonalData />
        </div>
      </div>
    </div>
  );
}
