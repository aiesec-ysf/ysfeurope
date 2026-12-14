import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Copy,
  Eye,
  EyeOff,
  GripVertical,
  History,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { cn } from '@/lib/cn';
import { imageUrl } from '@/lib/images';
import type { ImageAsset } from '@/lib/types';
import { useMediaQuery } from '@/lib/useMediaQuery';
import { useStaff } from '../auth/context';
import { contentChanges } from '../data/realtime';
import { describeError, describeSaveError } from '../lib/errors';
import { timeAgo } from '../lib/format';
import { MOD } from '../lib/keys';
import { setPrefs, usePrefs } from '../lib/prefs';
import { useStore } from '../lib/store';
import { mayLeave, useSaveShortcut, useUnsaved } from '../lib/unsaved';
import { Button, IconButton } from '../ui/Button';
import { PageHeader } from '../ui/Card';
import { Dialog } from '../ui/Dialog';
import { inputClass } from '../ui/Field';
import { Kbd } from '../ui/Kbd';
import { Menu } from '../ui/Menu';
import { SaveStatus, type SaveState } from '../ui/SaveStatus';
import { Skeleton } from '../ui/Skeleton';
import { StateMessage } from '../ui/StateMessage';
import { Switch } from '../ui/Switch';
import { toast } from '../ui/toast';
import {
  ConflictError,
  contentKey,
  deleteRow,
  duplicateRow,
  emptyRow,
  putInCache,
  reorder,
  saveRow,
  setPublished,
  useRowLabels,
  useRows,
} from './api';
import { COLLECTIONS } from './collections';
import { FieldInput } from './fields';
import { HistoryDialog } from './HistoryDialog';
import { PreviewPane } from './PreviewPane';
import type { CollectionDef, Row } from './types';
import { imagesIn, removeUnusedImages } from './storage';
import { UploadsContext, useUploadCleanup } from './uploads';
import { focusFirstError, sameValues, slugify, validate } from './validate';

const label = (def: CollectionDef, row: Row) =>
  String(row[def.primary] ?? '').trim() ||
  String(((row.image ?? row.photo ?? null) as ImageAsset | null)?.alt ?? '') ||
  `Untitled ${def.singular}`;

function sortRows(def: CollectionDef, rows: Row[]): Row[] {
  if (def.sort) return [...rows].sort(def.sort);
  return [...rows].sort((a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0));
}

function Thumb({ image }: { image: unknown }) {
  const asset = image as ImageAsset | null;
  if (!asset?.path)
    return <span aria-hidden="true" className="bg-a-bg size-10 shrink-0 rounded-md" />;
  return (
    <img
      src={imageUrl(asset.bucket, asset.path, Math.min(...asset.widths))}
      alt=""
      loading="lazy"
      className="bg-a-bg size-10 shrink-0 rounded-md object-cover"
    />
  );
}

interface RowActions {
  open: (id: string) => void;
  toggle: (row: Row) => void;
  duplicate: (row: Row) => void;
  remove: (row: Row) => void;
  rename: (row: Row, value: string) => void;
}

function ItemRow({
  def,
  row,
  sortable,
  actions,
}: {
  def: CollectionDef;
  row: Row;
  sortable: boolean;
  actions: RowActions;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: row.id, disabled: !sortable });
  const [renaming, setRenaming] = useState(false);
  const name = label(def, row);
  const secondary = def.secondary?.(row);
  const finishRename = (value: string) => {
    setRenaming(false);
    if (value.trim() && value.trim() !== String(row[def.primary] ?? ''))
      actions.rename(row, value.trim());
  };
  const max = def.fields.find((field) => field.name === def.primary)?.max;

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'bg-a-surface relative flex items-center gap-3 px-3 py-2.5',
        isDragging && 'shadow-a-pop z-10 rounded-lg',
        !row.is_published && 'opacity-70',
      )}
    >
      {sortable ? (
        <button
          ref={setActivatorNodeRef}
          type="button"
          aria-label={`Move ${name}`}
          className="text-a-faint hover:text-a-text -ml-1 flex size-7 shrink-0 cursor-grab touch-none items-center justify-center rounded active:cursor-grabbing"
          {...attributes}
          {...listeners}
        >
          <GripVertical aria-hidden="true" className="size-4" />
        </button>
      ) : null}
      {def.thumb ? <Thumb image={row[def.thumb]} /> : null}
      <div className="min-w-0 flex-1">
        {renaming ? (
          <input
            aria-label={`New ${def.fields.find((f) => f.name === def.primary)?.label.toLowerCase() ?? 'name'}`}
            defaultValue={String(row[def.primary] ?? '')}
            maxLength={max}
            // eslint-disable-next-line jsx-a11y/no-autofocus
            autoFocus
            onBlur={(event) => finishRename(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') finishRename(event.currentTarget.value);
              if (event.key === 'Escape') {
                event.stopPropagation();
                setRenaming(false);
              }
            }}
            className={cn(inputClass, 'h-8')}
          />
        ) : (
          <button
            type="button"
            onClick={() => actions.open(row.id)}
            className="block max-w-full truncate text-left font-medium hover:underline"
          >
            {name}
          </button>
        )}
        {secondary ? <p className="text-a-muted truncate text-[0.8125rem]">{secondary}</p> : null}
      </div>
      {row.is_published ? null : (
        <span className="bg-a-hover text-a-muted rounded px-1.5 py-0.5 text-[0.75rem]">Hidden</span>
      )}
      <Switch
        checked={row.is_published === true}
        onChange={() => actions.toggle(row)}
        label={`Show ${name} on the site`}
        hideLabel
      />
      <IconButton
        label={`Rename ${name}`}
        size="sm"
        className="max-sm:hidden"
        onClick={() => setRenaming(true)}
      >
        <Pencil aria-hidden="true" />
      </IconButton>
      <Menu
        trigger={(props) => (
          <IconButton label={`More for ${name}`} size="sm" {...props}>
            <MoreHorizontal aria-hidden="true" />
          </IconButton>
        )}
        items={[
          {
            label: 'Edit',
            icon: <Pencil aria-hidden="true" />,
            onSelect: () => actions.open(row.id),
          },
          ...(def.duplicable
            ? [
                {
                  label: 'Duplicate',
                  icon: <Copy aria-hidden="true" />,
                  onSelect: () => actions.duplicate(row),
                },
              ]
            : []),
          {
            label: 'Delete',
            icon: <Trash2 aria-hidden="true" />,
            tone: 'danger' as const,
            onSelect: () => actions.remove(row),
          },
        ]}
      />
    </li>
  );
}

function SortableList({
  def,
  rows,
  sortable,
  actions,
  onReorder,
}: {
  def: CollectionDef;
  rows: Row[];
  sortable: boolean;
  actions: RowActions;
  onReorder: (ids: string[]) => void;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const ids = rows.map((row) => row.id);
  const names = new Map(rows.map((row) => [row.id, label(def, row)]));
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    onReorder(arrayMove(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id))));
  };
  const position = (id: unknown) => ids.indexOf(String(id)) + 1;
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
      accessibility={{
        screenReaderInstructions: {
          draggable:
            'Press space or enter to pick up. Use the arrow keys to move, space or enter to drop, escape to cancel.',
        },
        announcements: {
          onDragStart: ({ active }) => `Picked up ${names.get(String(active.id))}.`,
          onDragOver: ({ active, over }) =>
            over
              ? `${names.get(String(active.id))} is at position ${position(over.id)} of ${ids.length}.`
              : '',
          onDragEnd: ({ active, over }) =>
            over
              ? `${names.get(String(active.id))} dropped at position ${position(over.id)}.`
              : 'Dropped.',
          onDragCancel: ({ active }) => `Moving ${names.get(String(active.id))} cancelled.`,
        },
      }}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <ul className="border-a-border divide-a-border divide-y overflow-hidden rounded-xl border">
          {rows.map((row) => (
            <ItemRow key={row.id} def={def} row={row} sortable={sortable} actions={actions} />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}

interface ItemEditorProps {
  def: CollectionDef;
  row: Row | undefined;
  rows: Row[];
  preset: Record<string, unknown>;
  onClose: (skipCheck?: boolean) => void;
  onCreated: (id: string) => void;
  onDraft: (draft: Row | null) => void;
  onDelete: (row: Row) => void;
  onDuplicate: (row: Row) => void;
}

/** The full form of one item, beside the preview: save with Ctrl+S, history, conflicts. */
function ItemEditor({
  def,
  row,
  rows,
  preset,
  onClose,
  onCreated,
  onDraft,
  onDelete,
  onDuplicate,
}: ItemEditorProps) {
  const queryClient = useQueryClient();
  const { user } = useStaff();
  const [initial] = useState<Row>(() => (row ? { ...row } : emptyRow(def, preset)));
  const [base, setBase] = useState<Row | null>(row ?? null);
  const [draft, setDraft] = useState<Row>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<SaveState>('idle');
  const [conflict, setConflict] = useState<ConflictError | null>(null);
  const [history, setHistory] = useState(false);
  const [openedAt, setOpenedAt] = useState(() => Date.now());
  const slugTouched = useRef(Boolean(row));
  const remote = useStore(contentChanges);
  const uploads = useUploadCleanup();
  const dirty = !sameValues(def.fields, draft, base ?? initial);

  useUnsaved(`${def.table}:${base?.id || 'new'}`, dirty);
  useEffect(() => onDraft(draft), [draft, onDraft]);
  useEffect(() => () => onDraft(null), [onDraft]);

  const change = (name: string, value: unknown) => {
    const field = def.fields.find((item) => item.name === name);
    if (field?.type === 'slug') slugTouched.current = true;
    setDraft((previous) => {
      const next = { ...previous, [name]: value };
      const slug = def.fields.find((item) => item.type === 'slug' && item.from === name);
      if (slug && !slugTouched.current) next[slug.name] = slugify(String(value ?? ''));
      return next;
    });
    setErrors(({ [name]: _gone, ...rest }) => rest);
    setState((current) => (current === 'saved' || current === 'error' ? 'idle' : current));
  };

  const save = async (force = false) => {
    if (state === 'saving') return;
    const found = validate(def.fields, draft, def.check);
    setErrors(found);
    if (Object.keys(found).length) {
      focusFirstError(found);
      toast.error('Not saved yet', { description: 'Check the highlighted fields.' });
      return;
    }
    if (base && !dirty && !force) {
      setState('saved');
      return;
    }
    setState('saving');
    try {
      const last = Math.max(0, ...rows.map((item) => Number(item.sort_order ?? 0)));
      const saved = await saveRow(def, draft, base, { force, sortOrder: last + 1 });
      setBase(saved);
      setDraft(saved);
      setConflict(null);
      setOpenedAt(Date.now());
      setState('saved');
      putInCache(queryClient, def.table, saved);
      // Images this save replaced or removed, and uploads it did not keep, are deleted.
      uploads.settle(imagesIn(base), imagesIn(saved));
      if (!base) onCreated(saved.id);
    } catch (error) {
      if (error instanceof ConflictError) {
        setConflict(error);
        setState('idle');
        return;
      }
      setState('error');
      toast.error('Not saved', { description: describeSaveError(error) });
    }
  };
  useSaveShortcut(() => void save());

  const loadTheirs = () => {
    const latest = conflict?.latest;
    if (!latest) return;
    const fresh = def.table === 'sessions' ? { ...latest, speaker_ids: draft.speaker_ids } : latest;
    setBase(fresh);
    setDraft(fresh);
    setConflict(null);
    setOpenedAt(Date.now());
    void queryClient.invalidateQueries({ queryKey: contentKey(def.table) });
  };

  const remoteChanged = Boolean(
    base &&
    remote &&
    remote.table === def.table &&
    remote.rowId === base.id &&
    remote.by !== user.id &&
    remote.receivedAt > openedAt,
  );
  const team = conflict?.changedBy;
  const title =
    String(draft[def.primary] ?? '').trim() ||
    (base ? `Untitled ${def.singular}` : `New ${def.singular}`);

  return (
    <div className="border-a-border bg-a-surface rounded-xl border motion-safe:animate-[admin-fade-in_150ms_ease-out]">
      <div className="border-a-border bg-a-surface sticky top-14 z-10 flex flex-wrap items-center gap-2 rounded-t-xl border-b px-3 py-2.5">
        <IconButton label="Back to the list" onClick={() => onClose()}>
          <ArrowLeft aria-hidden="true" />
        </IconButton>
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-semibold">{title}</h2>
          {base?.updated_at ? (
            <p className="text-a-faint text-[0.75rem]">
              Last saved {timeAgo(String(base.updated_at))}
            </p>
          ) : null}
        </div>
        <SaveStatus state={dirty ? 'dirty' : state} />
        {base ? (
          <Menu
            trigger={(props) => (
              <IconButton label="More actions" {...props}>
                <MoreHorizontal aria-hidden="true" />
              </IconButton>
            )}
            items={[
              {
                label: 'Version history',
                icon: <History aria-hidden="true" />,
                onSelect: () => setHistory(true),
              },
              ...(def.duplicable
                ? [
                    {
                      label: 'Duplicate',
                      icon: <Copy aria-hidden="true" />,
                      onSelect: () => onDuplicate(base),
                    },
                  ]
                : []),
              {
                label: 'Delete',
                icon: <Trash2 aria-hidden="true" />,
                tone: 'danger' as const,
                onSelect: () => onDelete(base),
              },
            ]}
          />
        ) : null}
        <Button variant="primary" disabled={state === 'saving'} onClick={() => void save()}>
          {state === 'saving' ? 'Saving…' : base ? 'Save' : `Add ${def.singular}`}
          <span className="hidden gap-0.5 opacity-80 sm:inline-flex" aria-hidden="true">
            <Kbd className="border-white/30 bg-white/10 text-white">{MOD}</Kbd>
            <Kbd className="border-white/30 bg-white/10 text-white">S</Kbd>
          </span>
        </Button>
      </div>

      {remoteChanged ? (
        <div
          role="alert"
          className="bg-a-warning-soft text-a-warning flex flex-wrap items-center gap-2 px-4 py-2.5 text-[0.8125rem]"
        >
          <span className="flex-1">Someone else just saved a change to this {def.singular}.</span>
          <Button
            size="sm"
            onClick={() =>
              void queryClient
                .fetchQuery({ queryKey: contentKey(def.table), staleTime: 0 })
                .then((list) => {
                  const latest = (list as Row[]).find((item) => item.id === base?.id);
                  if (latest) {
                    setBase(latest);
                    setDraft(latest);
                  }
                  setOpenedAt(Date.now());
                })
            }
          >
            Load their version
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setOpenedAt(Date.now())}>
            Keep mine
          </Button>
        </div>
      ) : null}

      <UploadsContext.Provider value={uploads.remember}>
        <div className="grid gap-x-4 gap-y-5 p-4 sm:grid-cols-2 sm:p-5">
          <div className="sm:col-span-2">
            <Switch
              checked={draft.is_published === true}
              onChange={(value) => change('is_published', value)}
              label="Show on the site"
              description="Hidden items stay here and can be shown again at any time."
            />
          </div>
          {def.fields.map((field) => (
            <FieldInput
              key={field.name}
              field={field}
              value={draft[field.name]}
              onChange={(value) => change(field.name, value)}
              error={errors[field.name]}
            />
          ))}
        </div>
      </UploadsContext.Provider>

      <HistoryDialog
        open={history}
        onClose={() => setHistory(false)}
        table={def.table}
        rowId={base?.id ?? null}
        fields={def.fields}
        onRestore={(values) => {
          const restored: Row = {
            ...draft,
            is_published: values.is_published ?? draft.is_published,
          };
          for (const field of def.fields)
            if (field.name in values) restored[field.name] = values[field.name];
          setDraft(restored);
          toast.info('Version restored in the editor', {
            description: 'Check the preview, then save to publish it.',
          });
        }}
      />
      <Dialog
        open={Boolean(conflict)}
        onClose={() => setConflict(null)}
        title={conflict?.latest ? 'Changed by someone else' : 'This item was deleted'}
        description={
          conflict?.latest
            ? `Someone${team ? '' : ' else'} saved this ${def.singular}${conflict.changedAt ? ` ${timeAgo(conflict.changedAt)}` : ''}, after you opened it. Saving yours replaces their changes.`
            : `Someone deleted this ${def.singular} while you were editing it. You can save your version as a new one.`
        }
        size="sm"
        footer={
          conflict?.latest ? (
            <>
              <Button onClick={loadTheirs}>Load their version</Button>
              <Button variant="primary" onClick={() => void save(true)}>
                Save mine anyway
              </Button>
            </>
          ) : (
            <>
              <Button onClick={() => setConflict(null)}>Cancel</Button>
              <Button
                variant="primary"
                onClick={() => {
                  setBase(null);
                  setConflict(null);
                  window.setTimeout(() => void save(), 0);
                }}
              >
                Save as new
              </Button>
            </>
          )
        }
      />
    </div>
  );
}

/** One collection: the list (reorder, show/hide, rename, duplicate, delete) or an item's editor, beside the live preview. */
export function Collection({
  def,
  intro,
  heading,
}: {
  def: CollectionDef;
  intro?: ReactNode;
  heading?: string;
}) {
  const queryClient = useQueryClient();
  const query = useRows(def.table);
  const [params, setParams] = useSearchParams();
  const editing = params.get('edit');
  const { preview } = usePrefs();
  const wide = useMediaQuery('(min-width: 1280px)');
  const showPreview = preview && wide;
  const [search, setSearch] = useState('');
  const [group, setGroup] = useState('all');
  const [created, setCreated] = useState<string | null>(null);
  const [draft, setDraft] = useState<Row | null>(null);
  const rows = useMemo(() => sortRows(def, query.data ?? []), [def, query.data]);
  const current = editing && editing !== 'new' ? rows.find((row) => row.id === editing) : undefined;

  const groupField = def.fields.find((field) => field.name === def.groupBy);
  const relationLabels = useRowLabels(
    groupField?.type === 'relation' ? groupField.relation?.table : undefined,
    groupField?.relation?.label,
  );
  const groups = useMemo(() => {
    if (!groupField) return [];
    const values =
      groupField.type === 'select'
        ? (groupField.options ?? []).map((option) => option.value)
        : [...relationLabels.keys()];
    for (const row of rows)
      if (!values.includes(String(row[groupField.name]))) values.push(String(row[groupField.name]));
    return values.map((value) => ({
      value,
      label:
        groupField.options?.find((option) => option.value === value)?.label ??
        relationLabels.get(value) ??
        'Other',
      rows: rows.filter((row) => String(row[groupField.name]) === value),
    }));
  }, [groupField, relationLabels, rows]);

  const focus = useMemo(
    () => (editing && editing !== 'new' ? { id: `row:${editing}` } : null),
    [editing],
  );

  const setEditing = useCallback(
    (id: string | null, replace = false) =>
      setParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          if (id) next.set('edit', id);
          else next.delete('edit');
          return next;
        },
        { replace },
      ),
    [setParams],
  );
  const open = async (id: string | null) => {
    if (await mayLeave()) setEditing(id);
  };

  const replaceRows = (update: (rows: Row[]) => Row[]) =>
    queryClient.setQueryData<Row[]>(contentKey(def.table), (old) => (old ? update(old) : old));
  const refresh = () => void queryClient.invalidateQueries({ queryKey: contentKey(def.table) });

  const actions: RowActions = {
    open: (id) => void open(id),
    toggle: (row) => {
      const value = !row.is_published;
      replaceRows((list) =>
        list.map((item) => (item.id === row.id ? { ...item, is_published: value } : item)),
      );
      setPublished(def.table, row.id, value)
        .then(() =>
          toast.success(value ? 'Shown on the site' : 'Hidden from the site', {
            description: label(def, row),
          }),
        )
        .catch((error: unknown) =>
          toast.error('Not changed', { description: describeSaveError(error) }),
        )
        .finally(refresh);
    },
    duplicate: (row) => {
      duplicateRow(def, row, rows)
        .then((copy) => {
          putInCache(queryClient, def.table, copy);
          toast.success('Copy added, hidden for now', {
            description: label(def, copy),
            action: { label: 'Open', onClick: () => void open(copy.id) },
          });
        })
        .catch((error: unknown) =>
          toast.error('Not duplicated', { description: describeSaveError(error) }),
        );
    },
    remove: (row) => {
      deleteRow(def, row)
        .then((undo) => {
          replaceRows((list) => list.filter((item) => item.id !== row.id));
          if (editing === row.id) setEditing(null, true);
          let undone = false;
          toast.success(`Deleted “${label(def, row)}”`, {
            // Once Undo is no longer offered, its images go too (unless something else shows them).
            onClose: () => {
              if (!undone) void removeUnusedImages(imagesIn(row));
            },
            action: {
              label: 'Undo',
              onClick: () => {
                undone = true;
                void undo()
                  .then(() => toast.success('Restored', { description: label(def, row) }))
                  .catch((error: unknown) =>
                    toast.error('Could not restore it', { description: describeSaveError(error) }),
                  )
                  .finally(refresh);
              },
            },
          });
        })
        .catch((error: unknown) =>
          toast.error('Not deleted', { description: describeSaveError(error) }),
        )
        .finally(refresh);
    },
    rename: (row, value) => {
      const field = def.fields.find((item) => item.name === def.primary);
      if (field?.max && value.length > field.max) {
        toast.error('Too long', { description: `At most ${field.max} characters.` });
        return;
      }
      replaceRows((list) =>
        list.map((item) => (item.id === row.id ? { ...item, [def.primary]: value } : item)),
      );
      saveRow(def, { ...row, [def.primary]: value }, row)
        .then((saved) => {
          putInCache(queryClient, def.table, saved);
          toast.success('Saved · live', { description: value });
        })
        .catch((error: unknown) => {
          refresh();
          toast.error('Not renamed', {
            description:
              error instanceof ConflictError
                ? 'Someone else changed it meanwhile. Open it to see their version.'
                : describeSaveError(error),
          });
        });
    },
  };

  const onReorder = (ids: string[]) => {
    const order = new Map(ids.map((id, index) => [id, index + 1]));
    replaceRows((list) =>
      sortRows(
        def,
        list.map((item) =>
          order.has(item.id) ? { ...item, sort_order: order.get(item.id) } : item,
        ),
      ),
    );
    reorder(def.table, ids)
      .then(() => toast.success('New order saved · live'))
      .catch((error: unknown) => {
        refresh();
        toast.error('The order was not saved', { description: describeError(error) });
      });
  };

  const needle = search.trim().toLowerCase();
  const filtered = needle
    ? rows.filter((row) =>
        def.fields.some(
          (field) =>
            typeof row[field.name] === 'string' &&
            (row[field.name] as string).toLowerCase().includes(needle),
        ),
      )
    : rows;
  const visibleGroups = groupField
    ? groups.filter((item) => group === 'all' || item.value === group)
    : [];
  const sortable = def.orderable && !needle;
  const preset = groupField && group !== 'all' ? { [groupField.name]: group } : {};
  const targets = rows
    .filter((row) => row.is_published)
    .map((row) => ({ id: `row:${row.id}`, texts: [String(row[def.primary] ?? '')] }));

  const list = (items: Row[]) => (
    <SortableList
      def={def}
      rows={items.filter((row) => filtered.includes(row))}
      sortable={sortable}
      actions={actions}
      onReorder={onReorder}
    />
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={heading ?? def.title}
        description={def.description}
        actions={
          <>
            {wide ? (
              <Button
                variant="ghost"
                icon={preview ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                onClick={() => setPrefs({ preview: !preview })}
              >
                {preview ? 'Hide preview' : 'Show preview'}
              </Button>
            ) : null}
            <Button
              variant="primary"
              icon={<Plus aria-hidden="true" />}
              onClick={() => void open('new')}
            >
              Add {def.singular}
            </Button>
          </>
        }
      />
      {intro}
      <div
        className={cn(
          showPreview && 'grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]',
        )}
      >
        <div className="min-w-0">
          {editing ? (
            current || editing === 'new' || editing === created ? (
              <ItemEditor
                key={editing === created ? 'new' : editing}
                def={def}
                row={current}
                rows={rows}
                preset={preset}
                onClose={(skip) => (skip ? setEditing(null) : void open(null))}
                onCreated={(id) => {
                  setCreated(id);
                  setEditing(id, true);
                }}
                onDraft={setDraft}
                onDelete={(row) => actions.remove(row)}
                onDuplicate={(row) => actions.duplicate(row)}
              />
            ) : query.isPending ? (
              <Skeleton className="h-96" />
            ) : (
              <StateMessage
                title={`This ${def.singular} no longer exists`}
                description="Someone may have deleted it."
                action={<Button onClick={() => setEditing(null)}>Back to the list</Button>}
              />
            )
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <label className="relative min-w-0 flex-1 sm:max-w-xs">
                  <span className="sr-only">Search {def.title.toLowerCase()}</span>
                  <Search
                    aria-hidden="true"
                    className="text-a-faint absolute top-1/2 left-3 size-4 -translate-y-1/2"
                  />
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search…"
                    className={cn(inputClass, 'h-9 pl-9')}
                  />
                </label>
                {groupField ? (
                  <div
                    role="group"
                    aria-label={`Filter by ${groupField.label.toLowerCase()}`}
                    className="flex flex-wrap gap-1"
                  >
                    {[{ value: 'all', label: 'All', rows }, ...groups].map((item) => (
                      <button
                        key={item.value}
                        type="button"
                        aria-pressed={group === item.value}
                        onClick={() => setGroup(item.value)}
                        className={cn(
                          'rounded-full border px-3 py-1 text-[0.8125rem]',
                          group === item.value
                            ? 'border-a-accent bg-a-accent-soft text-a-accent-text'
                            : 'border-a-border text-a-muted hover:bg-a-hover',
                        )}
                      >
                        {item.label}{' '}
                        <span className="tabular-nums opacity-70">{item.rows.length}</span>
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
              {query.isPending ? (
                <div className="space-y-2">
                  <Skeleton className="h-14" />
                  <Skeleton className="h-14" />
                  <Skeleton className="h-14" />
                </div>
              ) : query.isError ? (
                <StateMessage
                  tone="error"
                  title={`The ${def.title.toLowerCase()} could not be loaded`}
                  description={describeError(query.error)}
                  onRetry={() => void query.refetch()}
                />
              ) : !rows.length ? (
                <StateMessage
                  title={`No ${def.title.toLowerCase()} yet`}
                  action={
                    <Button
                      variant="primary"
                      icon={<Plus aria-hidden="true" />}
                      onClick={() => void open('new')}
                    >
                      Add {def.singular}
                    </Button>
                  }
                />
              ) : !filtered.length ? (
                <StateMessage
                  title="Nothing matches"
                  description="Try another word, or clear the search."
                />
              ) : groupField ? (
                visibleGroups.map((item) =>
                  item.rows.some((row) => filtered.includes(row)) ? (
                    <section key={item.value} aria-label={item.label} className="space-y-2">
                      {group === 'all' ? (
                        <h2 className="text-a-muted text-[0.8125rem] font-semibold tracking-wide uppercase">
                          {item.label}
                        </h2>
                      ) : null}
                      {list(item.rows)}
                    </section>
                  ) : null,
                )
              ) : (
                list(rows)
              )}
              {def.orderable && rows.length > 1 ? (
                <p className="text-a-faint text-[0.8125rem]">
                  {needle
                    ? 'Clear the search to change the order.'
                    : 'Drag the handles (or use the keyboard) to change the order on the site.'}
                </p>
              ) : null}
            </div>
          )}
        </div>
        {showPreview ? (
          <PreviewPane
            className="sticky top-20 h-[calc(100svh-6.5rem)]"
            path={def.preview(draft ?? current)}
            drafts={draft ? [{ table: def.table, row: draft }] : []}
            targets={targets}
            focus={focus}
            onPick={(id) => {
              if (id.startsWith('row:') && id.slice(4) !== editing) void open(id.slice(4));
            }}
          />
        ) : null}
      </div>
    </div>
  );
}

/** A collection screen by name (see collections.ts). */
export default function CollectionPage({ name }: { name: keyof typeof COLLECTIONS }) {
  return <Collection key={name} def={COLLECTIONS[name]} />;
}
