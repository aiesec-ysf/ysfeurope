import type { SupabaseClient } from '@supabase/supabase-js';
import { useQuery, type QueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { CollectionDef, FieldDef, Row } from './types';

/** The editors work on any content table, so they use the client without table types. */
export const db = supabase as unknown as SupabaseClient;

export const contentKey = (table: string) => ['admin', 'content', table] as const;

/** Columns the editors never send back. */
const META = ['created_at', 'updated_at', 'session_speakers'];

function fromDatabase(table: string, row: Row): Row {
  if (table !== 'sessions') return row;
  const links = (row.session_speakers ?? []) as { speaker_id: string; sort_order: number }[];
  const { session_speakers: _links, ...rest } = row;
  return {
    ...rest,
    speaker_ids: [...links]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((link) => link.speaker_id),
  } as Row;
}

export async function fetchRows(table: string): Promise<Row[]> {
  const select = table === 'sessions' ? '*, session_speakers(speaker_id, sort_order)' : '*';
  let query = db.from(table).select(select);
  query =
    table === 'agenda_days'
      ? query.order('day_date')
      : table === 'sessions'
        ? query.order('start_time')
        : table === 'site_strings'
          ? query.order('key')
          : query.order('sort_order').order('created_at');
  const { data, error } = await query;
  if (error) throw error;
  return (data as unknown as Row[]).map((row) => fromDatabase(table, row));
}

export function useRows(table: string) {
  return useQuery({
    queryKey: contentKey(table),
    queryFn: () => fetchRows(table),
    staleTime: 30_000,
    enabled: Boolean(table),
  });
}

/** Names of the rows of a table by id, e.g. for group headings. */
export function useRowLabels(table: string | undefined, label?: (row: Row) => string) {
  const rows = useRows(table ?? '');
  return new Map((table ? (rows.data ?? []) : []).map((row) => [row.id, label?.(row) ?? row.id]));
}

/** An empty item with each field's neutral value. */
export function emptyRow(def: CollectionDef, preset: Record<string, unknown> = {}): Row {
  const row: Row = { id: '', is_published: true };
  for (const field of def.fields) row[field.name] = emptyValue(field);
  return { ...row, ...preset };
}

function emptyValue(field: FieldDef): unknown {
  switch (field.type) {
    case 'toggle':
      return false;
    case 'image':
    case 'number':
    case 'date':
    case 'datetime':
    case 'relation':
      return null;
    case 'time':
      return field.required ? '09:00' : null;
    case 'list':
    case 'speakers':
    case 'organisers':
      return [];
    case 'select':
      return field.options?.[0]?.value ?? '';
    default:
      return '';
  }
}

/** The columns to write: the fields (without virtual ones) and whether it is shown. */
function payload(def: CollectionDef, row: Row): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const field of def.fields) {
    if (field.type === 'speakers') continue;
    const value = row[field.name];
    out[field.name] =
      field.type === 'text' || field.type === 'slug' ? String(value ?? '').trim() : value;
  }
  if ('is_published' in row) out.is_published = row.is_published;
  return out;
}

export class ConflictError extends Error {
  constructor(
    public latest: Row | null,
    public changedBy: string | null,
    public changedAt: string | null,
  ) {
    super('Someone else changed this item while you were editing it.');
  }
}

async function lastChange(table: string, id: string) {
  const { data } = await db
    .from('content_history')
    .select('changed_by, changed_at')
    .eq('table_name', table)
    .eq('row_id', id)
    .order('changed_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data ?? null) as { changed_by: string | null; changed_at: string } | null;
}

async function syncSpeakers(sessionId: string, speakerIds: unknown) {
  const ids = Array.isArray(speakerIds) ? (speakerIds as string[]) : [];
  const { error } = await db.from('session_speakers').delete().eq('session_id', sessionId);
  if (error) throw error;
  if (!ids.length) return;
  const { error: insertError } = await db
    .from('session_speakers')
    .insert(
      ids.map((speaker_id, sort_order) => ({ session_id: sessionId, speaker_id, sort_order })),
    );
  if (insertError) throw insertError;
}

/**
 * Saves an item. An existing item is only written if nobody changed it since it was opened
 * (its `updated_at` still matches); otherwise ConflictError says who did. `force` overwrites.
 */
export async function saveRow(
  def: CollectionDef,
  draft: Row,
  base: Row | null,
  options: { force?: boolean; sortOrder?: number } = {},
): Promise<Row> {
  const values = payload(def, draft);
  let saved: Row;
  if (!base) {
    if (def.orderable && options.sortOrder !== undefined) values.sort_order = options.sortOrder;
    if (draft.id) values.id = draft.id;
    const { data, error } = await db.from(def.table).insert(values).select().single();
    if (error) throw error;
    saved = data as Row;
  } else {
    let query = db.from(def.table).update(values).eq('id', base.id);
    if (!options.force && base.updated_at) query = query.eq('updated_at', base.updated_at);
    const { data, error } = await query.select();
    if (error) throw error;
    if (!data.length) {
      const [latest, change] = await Promise.all([
        db.from(def.table).select('*').eq('id', base.id).maybeSingle(),
        lastChange(def.table, base.id),
      ]);
      throw new ConflictError(
        (latest.data as Row | null) ?? null,
        change?.changed_by ?? null,
        change?.changed_at ?? null,
      );
    }
    saved = data[0] as Row;
  }
  if (def.table === 'sessions') {
    await syncSpeakers(saved.id, draft.speaker_ids);
    saved = { ...saved, speaker_ids: draft.speaker_ids ?? [] };
  }
  return saved;
}

/** Shows or hides an item on the site. */
export async function setPublished(table: string, id: string, value: boolean) {
  const { error } = await db.from(table).update({ is_published: value }).eq('id', id);
  if (error) throw error;
}

export async function reorder(table: string, ids: string[]) {
  const { error } = await db.rpc('reorder_items', { target_table: table, ordered_ids: ids });
  if (error) throw error;
}

/** Rows that go with an item and disappear with it (cascades), to bring back on Undo. */
async function dependents(table: string, id: string): Promise<{ table: string; rows: Row[] }[]> {
  const read = async (from: string, column: string, values: string[]) => {
    if (!values.length) return [];
    const { data, error } = await db.from(from).select('*').in(column, values);
    if (error) throw error;
    return data as Row[];
  };
  if (table === 'speakers')
    return [
      { table: 'session_speakers', rows: await read('session_speakers', 'speaker_id', [id]) },
    ];
  if (table === 'sessions')
    return [
      { table: 'session_speakers', rows: await read('session_speakers', 'session_id', [id]) },
    ];
  if (table === 'agenda_days') {
    const sessions = await read('sessions', 'day_id', [id]);
    const links = await read(
      'session_speakers',
      'session_id',
      sessions.map((s) => s.id),
    );
    return [
      { table: 'sessions', rows: sessions },
      { table: 'session_speakers', rows: links },
    ];
  }
  return [];
}

/** Deletes an item; the returned function puts it (and what went with it) back. */
export async function deleteRow(def: CollectionDef, row: Row): Promise<() => Promise<void>> {
  const extra = await dependents(def.table, row.id);
  const { error } = await db.from(def.table).delete().eq('id', row.id);
  if (error) throw error;
  return async () => {
    const original = Object.fromEntries(
      Object.entries(row).filter(([key]) => key !== 'speaker_ids' && key !== 'session_speakers'),
    );
    const { error: restoreError } = await db.from(def.table).insert(original);
    if (restoreError) throw restoreError;
    for (const group of extra) {
      if (!group.rows.length) continue;
      const { error: groupError } = await db.from(group.table).insert(group.rows);
      if (groupError) throw groupError;
    }
  };
}

const COPY_SUFFIX = ' (copy)';

/** A hidden copy at the end of the list, with a free profile address. */
export async function duplicateRow(def: CollectionDef, row: Row, rows: Row[]): Promise<Row> {
  const copy: Row = { ...row, id: '', is_published: false };
  for (const key of META) delete copy[key];
  const primary = def.fields.find((field) => field.name === def.primary);
  const name = String(row[def.primary] ?? '');
  if (primary && name) {
    copy[def.primary] = `${name.slice(0, (primary.max ?? 200) - COPY_SUFFIX.length)}${COPY_SUFFIX}`;
  }
  if (def.fields.some((field) => field.type === 'slug')) {
    const taken = new Set(rows.map((item) => String(item.slug)));
    let slug = `${String(row.slug)}-copy`;
    for (let n = 2; taken.has(slug); n++) slug = `${String(row.slug)}-copy-${n}`;
    copy.slug = slug;
  }
  const last = Math.max(0, ...rows.map((item) => Number(item.sort_order ?? 0)));
  return saveRow(def, copy, null, { sortOrder: last + 1 });
}

export interface HistoryEntry {
  id: number;
  action: 'insert' | 'update' | 'delete';
  old_data: Row | null;
  new_data: Row | null;
  changed_by: string | null;
  changed_at: string;
}

/** Labels of the fields a change touched. */
export function changedFields(entry: HistoryEntry, fields: FieldDef[]): string[] {
  const before: Record<string, unknown> = entry.old_data ?? {};
  const after: Record<string, unknown> = entry.new_data ?? {};
  const names = fields
    .filter(
      (field) =>
        JSON.stringify(before[field.name] ?? null) !== JSON.stringify(after[field.name] ?? null),
    )
    .map((field) => field.label);
  if (before.is_published !== after.is_published && entry.action === 'update') {
    names.push(after.is_published ? 'Shown on the site' : 'Hidden from the site');
  }
  return names;
}

export function useHistory(table: string, rowId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: ['admin', 'content', 'history', table, rowId],
    enabled: enabled && Boolean(rowId),
    queryFn: async () => {
      const { data, error } = await db
        .from('content_history')
        .select('id, action, old_data, new_data, changed_by, changed_at')
        .eq('table_name', table)
        .eq('row_id', rowId ?? '')
        .order('changed_at', { ascending: false })
        .limit(40);
      if (error) throw error;
      return data as HistoryEntry[];
    },
  });
}

/** Puts a saved item into the cached list at once (the list refreshes in the background). */
export function putInCache(queryClient: QueryClient, table: string, row: Row) {
  queryClient.setQueryData<Row[]>(contentKey(table), (old) => {
    if (!old) return old;
    const index = old.findIndex((item) => item.id === row.id);
    if (index < 0) return [...old, row];
    const next = [...old];
    next[index] = { ...old[index], ...row };
    return next;
  });
  void queryClient.invalidateQueries({ queryKey: contentKey(table) });
}
