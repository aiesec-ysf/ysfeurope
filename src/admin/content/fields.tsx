import { ArrowDown, ArrowUp, Bold, Heading2, Italic, Link2, List, Plus, X } from 'lucide-react';
import { useId, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import type { ImageAsset, Organiser } from '@/lib/types';
import { fromZonedInput, toZonedInput } from '../lib/zone';
import { Button, IconButton } from '../ui/Button';
import { inputClass } from '../ui/Field';
import { Switch } from '../ui/Switch';
import { useRows } from './api';
import { ImageInput } from './ImageInput';
import type { FieldDef } from './types';
import { isLink } from './validate';

const textareaClass = cn(inputClass, '[field-sizing:content] h-auto min-h-24 py-2 leading-relaxed');

interface ShellProps {
  id: string;
  field: FieldDef;
  error?: string;
  length?: number;
  children: (describedBy: string | undefined) => ReactNode;
  /** The label is a legend of a group (lists, toggles). */
  group?: boolean;
}

/** Label, hint, counter and error around an input. */
function Shell({ id, field, error, length, children, group }: ShellProps) {
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = cn(field.hint && hintId, error && errorId) || undefined;
  const near = field.max && length !== undefined && length > field.max * 0.8;
  const Label = group ? 'p' : 'label';
  return (
    <div data-field={field.name} className={cn(field.half ? 'sm:col-span-1' : 'sm:col-span-2')}>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <Label
          {...(group ? { id: `${id}-label` } : { htmlFor: id })}
          className="text-a-text font-medium"
        >
          {field.label}
          {field.required ? <span className="text-a-faint"> · required</span> : null}
        </Label>
        {near ? (
          <span
            className={cn(
              'text-[0.75rem] tabular-nums',
              length > (field.max ?? 0) ? 'text-a-danger' : 'text-a-faint',
            )}
          >
            {length}/{field.max}
          </span>
        ) : null}
      </div>
      {children(describedBy)}
      {field.hint ? (
        <p id={hintId} className="text-a-muted mt-1.5 text-[0.8125rem]">
          {field.hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="text-a-danger mt-1.5 text-[0.8125rem] font-medium">
          {error}
        </p>
      ) : null}
    </div>
  );
}

interface RichTextProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  blocks?: boolean;
  invalid: boolean;
  describedBy?: string;
  disabled?: boolean;
}

/** The site's safe text format with a toolbar: **bold**, *italic*, [links](…), lists, headings. */
function RichText({ id, value, onChange, blocks, invalid, describedBy, disabled }: RichTextProps) {
  const area = useRef<HTMLTextAreaElement>(null);
  const [linking, setLinking] = useState<{ start: number; end: number } | null>(null);
  const [target, setTarget] = useState('');

  const replace = (start: number, end: number, text: string, select: [number, number]) => {
    onChange(value.slice(0, start) + text + value.slice(end));
    requestAnimationFrame(() => {
      area.current?.focus();
      area.current?.setSelectionRange(start + select[0], start + select[1]);
    });
  };
  const wrap = (mark: string) => {
    const el = area.current;
    if (!el) return;
    const { selectionStart: start, selectionEnd: end } = el;
    const inner = value.slice(start, end) || 'text';
    replace(start, end, `${mark}${inner}${mark}`, [mark.length, mark.length + inner.length]);
  };
  const prefix = (mark: string) => {
    const el = area.current;
    if (!el) return;
    const start = value.lastIndexOf('\n', el.selectionStart - 1) + 1;
    const nextBreak = value.indexOf('\n', el.selectionEnd);
    const end = nextBreak < 0 ? value.length : nextBreak;
    const lines = value.slice(start, end).split('\n');
    const all = lines.every((line) => line.startsWith(mark));
    const text = lines.map((line) => (all ? line.slice(mark.length) : mark + line)).join('\n');
    replace(start, end, text, [0, text.length]);
  };
  const addLink = () => {
    if (!linking || !isLink(target.trim())) return;
    const label = value.slice(linking.start, linking.end) || 'link text';
    const text = `[${label}](${target.trim()})`;
    replace(linking.start, linking.end, text, [1, 1 + label.length]);
    setLinking(null);
    setTarget('');
  };

  const run = (tool: string) => {
    const el = area.current;
    if (tool === 'bold') wrap('**');
    else if (tool === 'italic') wrap('*');
    else if (tool === 'list') prefix('- ');
    else if (tool === 'heading') prefix('## ');
    else if (tool === 'link' && el) setLinking({ start: el.selectionStart, end: el.selectionEnd });
  };
  const tools = [
    { id: 'bold', label: 'Bold (Ctrl+B)', icon: Bold },
    { id: 'italic', label: 'Italic (Ctrl+I)', icon: Italic },
    { id: 'link', label: 'Link', icon: Link2 },
    { id: 'list', label: 'Bulleted list', icon: List },
    ...(blocks ? [{ id: 'heading', label: 'Heading', icon: Heading2 }] : []),
  ];

  return (
    <div
      className={cn(
        'border-a-border bg-a-surface focus-within:border-a-accent focus-within:ring-a-accent/25 rounded-md border focus-within:ring-2',
        invalid && 'border-a-danger',
      )}
    >
      <div
        role="toolbar"
        aria-label="Formatting"
        className="border-a-border flex flex-wrap items-center gap-0.5 border-b p-1"
      >
        {tools.map((tool) => (
          <IconButton
            key={tool.label}
            label={tool.label}
            size="sm"
            disabled={disabled}
            onClick={() => run(tool.id)}
          >
            <tool.icon aria-hidden="true" />
          </IconButton>
        ))}
        {linking ? (
          <span className="ml-1 flex min-w-0 flex-1 items-center gap-1">
            <input
              aria-label="Link to: a page (/register), https://… or mailto:…"
              placeholder="/register or https://…"
              value={target}
              // eslint-disable-next-line jsx-a11y/no-autofocus
              autoFocus
              onChange={(event) => setTarget(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  addLink();
                } else if (event.key === 'Escape') {
                  event.stopPropagation();
                  setLinking(null);
                }
              }}
              className={cn(
                inputClass,
                'h-7 min-w-0 flex-1 text-[0.8125rem]',
                target && !isLink(target.trim()) && 'border-a-danger',
              )}
            />
            <Button size="sm" variant="primary" disabled={!isLink(target.trim())} onClick={addLink}>
              Add link
            </Button>
            <IconButton label="Cancel the link" size="sm" onClick={() => setLinking(null)}>
              <X aria-hidden="true" />
            </IconButton>
          </span>
        ) : (
          <span className="text-a-faint ml-auto hidden px-2 text-[0.75rem] sm:inline">
            **bold** · *italic* · [text](link) · - list{blocks ? ' · ## heading' : ''}
          </span>
        )}
      </div>
      <textarea
        ref={area}
        id={id}
        value={value}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
          const key = event.key.toLowerCase();
          if (key === 'b' || key === 'i') {
            event.preventDefault();
            wrap(key === 'b' ? '**' : '*');
          }
        }}
        rows={blocks ? 14 : 5}
        className="text-a-text block [field-sizing:content] max-h-[32rem] min-h-28 w-full resize-y bg-transparent px-3 py-2 leading-relaxed outline-none"
      />
    </div>
  );
}

function ListInput({
  id,
  value,
  onChange,
  max,
  disabled,
}: {
  id: string;
  value: string[];
  onChange: (value: string[]) => void;
  max: number;
  disabled?: boolean;
}) {
  const set = (index: number, text: string) =>
    onChange(value.map((item, i) => (i === index ? text : item)));
  const move = (index: number, by: number) => {
    const next = [...value];
    const [item] = next.splice(index, 1);
    next.splice(index + by, 0, item ?? '');
    onChange(next);
  };
  return (
    <ul aria-labelledby={`${id}-label`} className="space-y-1.5">
      {value.map((item, index) => (
        <li key={index} className="flex items-center gap-1">
          <input
            aria-label={`Line ${index + 1}`}
            value={item}
            maxLength={max}
            disabled={disabled}
            onChange={(event) => set(index, event.target.value)}
            className={cn(inputClass, 'h-9')}
          />
          <IconButton
            label={`Move line ${index + 1} up`}
            size="sm"
            disabled={disabled || index === 0}
            onClick={() => move(index, -1)}
          >
            <ArrowUp aria-hidden="true" />
          </IconButton>
          <IconButton
            label={`Move line ${index + 1} down`}
            size="sm"
            disabled={disabled || index === value.length - 1}
            onClick={() => move(index, 1)}
          >
            <ArrowDown aria-hidden="true" />
          </IconButton>
          <IconButton
            label={`Remove line ${index + 1}`}
            size="sm"
            disabled={disabled}
            onClick={() => onChange(value.filter((_, i) => i !== index))}
          >
            <X aria-hidden="true" />
          </IconButton>
        </li>
      ))}
      <li>
        <Button
          size="sm"
          variant="ghost"
          icon={<Plus aria-hidden="true" />}
          disabled={disabled || value.length >= 20}
          onClick={() => onChange([...value, ''])}
        >
          Add a line
        </Button>
      </li>
    </ul>
  );
}

function SpeakersInput({
  id,
  value,
  onChange,
  disabled,
}: {
  id: string;
  value: string[];
  onChange: (value: string[]) => void;
  disabled?: boolean;
}) {
  const speakers = useRows('speakers');
  const byId = new Map((speakers.data ?? []).map((row) => [row.id, row]));
  const free = (speakers.data ?? []).filter((row) => !value.includes(row.id));
  const move = (index: number, by: number) => {
    const next = [...value];
    const [item] = next.splice(index, 1);
    if (item) next.splice(index + by, 0, item);
    onChange(next);
  };
  return (
    <div className="space-y-2">
      {value.length ? (
        <ol aria-labelledby={`${id}-label`} className="space-y-1">
          {value.map((speakerId, index) => {
            const name = String(byId.get(speakerId)?.name ?? 'Unknown speaker');
            return (
              <li
                key={speakerId}
                className="border-a-border flex items-center gap-1 rounded-md border py-1 pr-1 pl-3"
              >
                <span className="min-w-0 flex-1 truncate">{name}</span>
                <IconButton
                  label={`Move ${name} up`}
                  size="sm"
                  disabled={disabled || index === 0}
                  onClick={() => move(index, -1)}
                >
                  <ArrowUp aria-hidden="true" />
                </IconButton>
                <IconButton
                  label={`Move ${name} down`}
                  size="sm"
                  disabled={disabled || index === value.length - 1}
                  onClick={() => move(index, 1)}
                >
                  <ArrowDown aria-hidden="true" />
                </IconButton>
                <IconButton
                  label={`Remove ${name}`}
                  size="sm"
                  disabled={disabled}
                  onClick={() => onChange(value.filter((item) => item !== speakerId))}
                >
                  <X aria-hidden="true" />
                </IconButton>
              </li>
            );
          })}
        </ol>
      ) : null}
      <select
        id={id}
        value=""
        disabled={disabled || !free.length}
        onChange={(event) => event.target.value && onChange([...value, event.target.value])}
        className={inputClass}
      >
        <option value="">{free.length ? 'Add a speaker…' : 'Every speaker is added'}</option>
        {free.map((row) => (
          <option key={row.id} value={row.id}>
            {String(row.name)}
            {row.is_published ? '' : ' (hidden)'}
          </option>
        ))}
      </select>
    </div>
  );
}

function OrganisersInput({
  value,
  onChange,
  disabled,
}: {
  value: Organiser[];
  onChange: (value: Organiser[]) => void;
  disabled?: boolean;
}) {
  const set = (index: number, patch: Partial<Organiser>) =>
    onChange(value.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  return (
    <div className="space-y-1.5">
      {value.map((item, index) => (
        <div key={index} className="flex items-center gap-1">
          <input
            aria-label={`Organiser ${index + 1}: name`}
            placeholder="Name"
            value={item.name}
            disabled={disabled}
            onChange={(event) => set(index, { name: event.target.value })}
            className={cn(inputClass, 'h-9')}
          />
          <input
            aria-label={`Organiser ${index + 1}: website`}
            placeholder="https://…"
            value={item.url ?? ''}
            disabled={disabled}
            onChange={(event) => set(index, { url: event.target.value })}
            className={cn(inputClass, 'h-9')}
          />
          <IconButton
            label={`Remove organiser ${index + 1}`}
            size="sm"
            disabled={disabled}
            onClick={() => onChange(value.filter((_, i) => i !== index))}
          >
            <X aria-hidden="true" />
          </IconButton>
        </div>
      ))}
      <Button
        size="sm"
        variant="ghost"
        icon={<Plus aria-hidden="true" />}
        disabled={disabled}
        onClick={() => onChange([...value, { name: '', url: '' }])}
      >
        Add an organiser
      </Button>
    </div>
  );
}

function RelationInput({
  id,
  field,
  value,
  onChange,
  invalid,
  describedBy,
  disabled,
}: {
  id: string;
  field: FieldDef;
  value: string | null;
  onChange: (value: string | null) => void;
  invalid: boolean;
  describedBy?: string;
  disabled?: boolean;
}) {
  const rows = useRows(field.relation?.table ?? '');
  return (
    <select
      id={id}
      value={value ?? ''}
      disabled={disabled}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      onChange={(event) => onChange(event.target.value || null)}
      className={inputClass}
    >
      <option value="" disabled={field.required}>
        {field.relation?.none ?? 'Choose…'}
      </option>
      {(rows.data ?? []).map((row) => (
        <option key={row.id} value={row.id}>
          {field.relation?.label(row) || 'Untitled'}
        </option>
      ))}
    </select>
  );
}

interface FieldInputProps {
  field: FieldDef;
  value: unknown;
  onChange: (value: unknown) => void;
  error?: string;
  disabled?: boolean;
  /** For date and time fields: the event's time zone. */
  zone?: string;
  /** Called when the field gets focus (the preview shows it). */
  onFocus?: () => void;
}

/** One field of an editor, by its type. */
export function FieldInput({
  field,
  value,
  onChange,
  error,
  disabled,
  zone = 'Europe/Brussels',
  onFocus,
}: FieldInputProps) {
  const id = useId();
  const invalid = Boolean(error);
  const text = typeof value === 'string' ? value : '';
  const common = (describedBy?: string) => ({
    id,
    disabled,
    'aria-invalid': invalid || undefined,
    'aria-describedby': describedBy,
    onFocus,
  });

  switch (field.type) {
    case 'toggle':
      return (
        <div data-field={field.name} className="sm:col-span-2">
          <Switch
            checked={value === true}
            onChange={onChange}
            label={field.label}
            description={field.hint}
            disabled={disabled}
          />
        </div>
      );
    case 'image':
      return (
        <Shell id={id} field={field} error={error}>
          {(describedBy) => (
            <ImageInput
              id={id}
              field={field}
              value={(value as ImageAsset | null) ?? null}
              onChange={onChange}
              error={error}
              disabled={disabled}
              describedBy={describedBy}
            />
          )}
        </Shell>
      );
    case 'rich':
      return (
        <Shell id={id} field={field} error={error} length={text.length}>
          {(describedBy) => (
            <div onFocusCapture={onFocus}>
              <RichText
                id={id}
                value={text}
                onChange={onChange}
                blocks={field.blocks}
                invalid={invalid}
                describedBy={describedBy}
                disabled={disabled}
              />
            </div>
          )}
        </Shell>
      );
    case 'textarea':
      return (
        <Shell id={id} field={field} error={error} length={text.length}>
          {(describedBy) => (
            <textarea
              {...common(describedBy)}
              value={text}
              rows={3}
              onChange={(event) => onChange(event.target.value)}
              className={textareaClass}
            />
          )}
        </Shell>
      );
    case 'select':
      return (
        <Shell id={id} field={field} error={error}>
          {(describedBy) => (
            <select
              {...common(describedBy)}
              value={text}
              onChange={(event) => onChange(event.target.value)}
              className={inputClass}
            >
              {field.options?.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          )}
        </Shell>
      );
    case 'relation':
      return (
        <Shell id={id} field={field} error={error}>
          {(describedBy) => (
            <RelationInput
              id={id}
              field={field}
              value={(value as string | null) ?? null}
              onChange={onChange}
              invalid={invalid}
              describedBy={describedBy}
              disabled={disabled}
            />
          )}
        </Shell>
      );
    case 'list':
      return (
        <Shell id={id} field={field} error={error} group>
          {() => (
            <ListInput
              id={id}
              value={(value as string[] | null) ?? []}
              onChange={onChange}
              max={field.max ?? 200}
              disabled={disabled}
            />
          )}
        </Shell>
      );
    case 'speakers':
      return (
        <Shell id={id} field={field} error={error}>
          {() => (
            <SpeakersInput
              id={id}
              value={(value as string[] | null) ?? []}
              onChange={onChange}
              disabled={disabled}
            />
          )}
        </Shell>
      );
    case 'organisers':
      return (
        <Shell id={id} field={field} error={error} group>
          {() => (
            <OrganisersInput
              value={(value as Organiser[] | null) ?? []}
              onChange={onChange}
              disabled={disabled}
            />
          )}
        </Shell>
      );
    case 'number':
      return (
        <Shell id={id} field={field} error={error}>
          {(describedBy) => (
            <input
              {...common(describedBy)}
              type="number"
              inputMode="numeric"
              value={value == null ? '' : String(value)}
              min={field.min}
              max={field.max}
              onChange={(event) =>
                onChange(event.target.value === '' ? null : Number(event.target.value))
              }
              className={inputClass}
            />
          )}
        </Shell>
      );
    case 'date':
    case 'time':
      return (
        <Shell id={id} field={field} error={error}>
          {(describedBy) => (
            <input
              {...common(describedBy)}
              type={field.type}
              value={field.type === 'time' ? text.slice(0, 5) : text}
              onChange={(event) => onChange(event.target.value || null)}
              className={inputClass}
            />
          )}
        </Shell>
      );
    case 'datetime':
      return (
        <Shell
          id={id}
          field={{ ...field, hint: field.hint ?? `On the event's clock (${zone}).` }}
          error={error}
        >
          {(describedBy) => (
            <input
              {...common(describedBy)}
              type="datetime-local"
              value={toZonedInput(value as string | null, zone)}
              onChange={(event) => onChange(fromZonedInput(event.target.value, zone))}
              className={inputClass}
            />
          )}
        </Shell>
      );
    default:
      return (
        <Shell id={id} field={field} error={error} length={text.length}>
          {(describedBy) => (
            <input
              {...common(describedBy)}
              type={field.type === 'email' ? 'email' : field.type === 'url' ? 'url' : 'text'}
              inputMode={field.type === 'url' || field.type === 'link' ? 'url' : undefined}
              spellCheck={field.type === 'text' || undefined}
              value={text}
              onChange={(event) => onChange(event.target.value)}
              className={inputClass}
            />
          )}
        </Shell>
      );
  }
}
