import { useQuery, type QueryClient } from '@tanstack/react-query';
import type { Database } from '@/lib/database.types';
import { supabase } from '@/lib/supabase';
import { countryName, formatDateTime, humanize } from '../lib/format';
import type { Cell, Sheet } from '../lib/export';

export type Registration = Omit<Database['public']['Tables']['registrations']['Row'], 'honeypot'>;

export const STATUSES = ['pending', 'accepted', 'waitlisted', 'rejected', 'checked_in'] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_LABELS: Record<Status, string> = {
  pending: 'Pending',
  accepted: 'Accepted',
  waitlisted: 'Waiting list',
  rejected: 'Declined',
  checked_in: 'Checked in',
};

export const STATUS_STYLES: Record<Status, string> = {
  pending: 'bg-a-warning-soft text-a-warning',
  accepted: 'bg-a-success-soft text-a-success',
  waitlisted: 'bg-a-accent-soft text-a-accent-text',
  rejected: 'bg-a-danger-soft text-a-danger',
  checked_in: 'bg-a-success text-white',
};

const COLUMNS =
  'id, created_at, updated_at, full_name, email, country, city, organisation, occupation, date_of_birth, participation, team_name, dietary_needs, accessibility_needs, heard_from, referrer_domain, utm_source, utm_medium, utm_campaign, status, status_changed_at, checked_in_at, admin_notes, consent, consent_timestamp, consent_policy_version';

export const registrationsKey = ['admin', 'registrations', 'all'] as const;
const PAGE = 1000;

/** Every registration, newest first, in pages of 1,000 (the API's limit per request). */
async function fetchRegistrations(): Promise<Registration[]> {
  const all: Registration[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('registrations')
      .select(COLUMNS)
      .order('created_at', { ascending: false })
      .range(from, from + PAGE - 1);
    if (error) throw error;
    all.push(...data);
    if (data.length < PAGE) return all;
  }
}

export function useRegistrations() {
  return useQuery({
    queryKey: registrationsKey,
    queryFn: fetchRegistrations,
    staleTime: 5 * 60_000,
  });
}

export interface RegistrationChange {
  type: 'INSERT' | 'UPDATE' | 'DELETE';
  row?: Record<string, unknown>;
  id?: string;
}

/** Live changes go straight into the list, so thousands of rows are never fetched again for one. */
export function patchRegistrations(queryClient: QueryClient, changes: RegistrationChange[]) {
  if (!changes.length) return;
  queryClient.setQueryData<Registration[]>(registrationsKey, (old) => {
    if (!old) return old;
    const byId = new Map(old.map((row) => [row.id, row]));
    const added: Registration[] = [];
    for (const change of changes) {
      if (change.type === 'DELETE') {
        if (change.id) byId.delete(change.id);
        continue;
      }
      if (!change.row) continue;
      const { honeypot: _hidden, ...rest } = change.row;
      const row = rest as unknown as Registration;
      if (!byId.has(row.id)) added.unshift(row);
      byId.set(row.id, row);
    }
    const addedIds = new Set(added.map((row) => row.id));
    return [...added, ...[...byId.values()].filter((row) => !addedIds.has(row.id))];
  });
}

/** Writes a change to many rows in batches (a long list of ids does not fit in one request). */
export async function updateMany(
  ids: string[],
  values: Database['public']['Tables']['registrations']['Update'],
) {
  for (let i = 0; i < ids.length; i += 150) {
    const { error } = await supabase
      .from('registrations')
      .update(values)
      .in('id', ids.slice(i, i + 150));
    if (error) throw error;
  }
}

export async function deleteMany(ids: string[]) {
  for (let i = 0; i < ids.length; i += 150) {
    const { error } = await supabase
      .from('registrations')
      .delete()
      .in('id', ids.slice(i, i + 150));
    if (error) throw error;
  }
}

export function ageOn(dateOfBirth: string, day = new Date()): number {
  const [y = 0, m = 1, d = 1] = dateOfBirth.split('-').map(Number);
  let age = day.getFullYear() - y;
  if (day.getMonth() + 1 < m || (day.getMonth() + 1 === m && day.getDate() < d)) age -= 1;
  return age;
}

export const sourceOf = (row: Registration) => row.utm_source || row.referrer_domain || 'Direct';

export interface Column {
  id: string;
  label: string;
  width: number;
  /** Shown before the person chooses columns. */
  initial?: boolean;
  text: (row: Registration) => string;
  /** Sort key when it differs from the text. */
  sort?: (row: Registration) => string | number;
}

export const COLUMNS_LIST: Column[] = [
  { id: 'full_name', label: 'Name', width: 210, initial: true, text: (r) => r.full_name },
  { id: 'email', label: 'Email', width: 250, initial: true, text: (r) => r.email },
  {
    id: 'status',
    label: 'Status',
    width: 130,
    initial: true,
    text: (r) => STATUS_LABELS[r.status as Status] ?? r.status,
    sort: (r) => STATUSES.indexOf(r.status as Status),
  },
  {
    id: 'created_at',
    label: 'Registered',
    width: 150,
    initial: true,
    text: (r) => formatDateTime(r.created_at),
    sort: (r) => r.created_at,
  },
  {
    id: 'country',
    label: 'Country',
    width: 150,
    initial: true,
    text: (r) => countryName(r.country),
  },
  { id: 'city', label: 'City', width: 130, text: (r) => r.city },
  {
    id: 'organisation',
    label: 'Organisation',
    width: 200,
    initial: true,
    text: (r) => r.organisation,
  },
  {
    id: 'occupation',
    label: 'Occupation',
    width: 160,
    initial: true,
    text: (r) => humanize(r.occupation),
  },
  {
    id: 'age',
    label: 'Age',
    width: 70,
    initial: true,
    text: (r) => String(ageOn(r.date_of_birth)),
    sort: (r) => r.date_of_birth,
  },
  {
    id: 'participation',
    label: 'Joins',
    width: 110,
    initial: true,
    text: (r) => humanize(r.participation),
  },
  { id: 'team_name', label: 'Team', width: 160, initial: true, text: (r) => r.team_name },
  { id: 'dietary_needs', label: 'Dietary needs', width: 180, text: (r) => r.dietary_needs },
  {
    id: 'accessibility_needs',
    label: 'Accessibility',
    width: 180,
    text: (r) => r.accessibility_needs,
  },
  { id: 'heard_from', label: 'Heard from', width: 140, text: (r) => humanize(r.heard_from) },
  { id: 'source', label: 'Source', width: 150, text: sourceOf },
  { id: 'utm_campaign', label: 'Campaign', width: 140, text: (r) => r.utm_campaign },
  {
    id: 'admin_notes',
    label: 'Notes',
    width: 220,
    text: (r) => r.admin_notes.replace(/\s+/g, ' '),
  },
  {
    id: 'checked_in_at',
    label: 'Checked in',
    width: 150,
    text: (r) => (r.checked_in_at ? formatDateTime(r.checked_in_at) : ''),
    sort: (r) => r.checked_in_at ?? '',
  },
];

/** Everything about the registrations, for a spreadsheet. */
export function registrationSheet(rows: Registration[]): Sheet {
  const columns: [string, (r: Registration) => Cell][] = [
    ['Name', (r) => r.full_name],
    ['Email', (r) => r.email],
    ['Status', (r) => STATUS_LABELS[r.status as Status] ?? r.status],
    ['Registered', (r) => r.created_at],
    ['Country', (r) => countryName(r.country)],
    ['Country code', (r) => r.country],
    ['City', (r) => r.city],
    ['Organisation', (r) => r.organisation],
    ['Occupation', (r) => humanize(r.occupation)],
    ['Date of birth', (r) => r.date_of_birth],
    ['Age', (r) => ageOn(r.date_of_birth)],
    ['Joins', (r) => humanize(r.participation)],
    ['Team', (r) => r.team_name],
    ['Dietary needs', (r) => r.dietary_needs],
    ['Accessibility needs', (r) => r.accessibility_needs],
    ['Heard from', (r) => humanize(r.heard_from)],
    ['Referrer', (r) => r.referrer_domain],
    ['UTM source', (r) => r.utm_source],
    ['UTM medium', (r) => r.utm_medium],
    ['UTM campaign', (r) => r.utm_campaign],
    ['Status changed', (r) => r.status_changed_at],
    ['Checked in', (r) => r.checked_in_at],
    ['Notes', (r) => r.admin_notes],
    ['Consent given', (r) => r.consent_timestamp],
    ['Privacy policy version', (r) => r.consent_policy_version],
    ['ID', (r) => r.id],
  ];
  return {
    name: 'Registrations',
    columns: columns.map(([label]) => label),
    rows: rows.map((row) => columns.map(([, value]) => value(row))),
  };
}
