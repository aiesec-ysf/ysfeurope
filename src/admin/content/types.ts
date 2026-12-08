import type { DraftTable } from '@/features/preview/protocol';
import type { IMAGE_PRESETS } from '@/lib/images';
import type { Bucket } from '@/lib/types';

/** A database row as the editors handle it. */
export type Row = { id: string } & Record<string, unknown>;

export type FieldType =
  | 'text'
  | 'textarea'
  | 'rich'
  | 'url'
  | 'link'
  | 'email'
  | 'number'
  | 'select'
  | 'toggle'
  | 'image'
  | 'date'
  | 'time'
  | 'datetime'
  | 'list'
  | 'slug'
  | 'relation'
  | 'speakers'
  | 'organisers';

export interface Option {
  value: string;
  label: string;
}

export interface ImageConfig {
  bucket: Bucket;
  folder: string;
  preset: keyof typeof IMAGE_PRESETS;
  /** Width ÷ height of the crop; none = free. */
  aspect?: number;
}

export interface FieldDef {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  /** Most characters (text) or the largest number. */
  max?: number;
  min?: number;
  hint?: string;
  options?: readonly Option[];
  image?: ImageConfig;
  /** slug: the field it is made from. */
  from?: string;
  relation?: { table: string; label: (row: Row) => string; none?: string };
  /** Rich text: headings too (long texts such as the policies). */
  blocks?: boolean;
  /** Half the width on wide screens. */
  half?: boolean;
  /** Only admins may change it. */
  adminOnly?: boolean;
}

export interface CollectionDef {
  table: DraftTable;
  title: string;
  /** "speaker": used in "Add a speaker", "Delete this speaker"… */
  singular: string;
  description: string;
  fields: FieldDef[];
  /** The field that names an item (and the inline quick edit). */
  primary: string;
  secondary?: (row: Row) => string;
  /** Image field shown as the thumbnail. */
  thumb?: string;
  /** Items are grouped by this select or relation field. */
  groupBy?: string;
  /** Drag and drop sets the order (sort_order). */
  orderable: boolean;
  duplicable?: boolean;
  /** Sorts the list when it is not ordered by hand. */
  sort?: (a: Row, b: Row) => number;
  /** The page of the site that shows the items. */
  preview: (row?: Row) => string;
  /** Cross-field checks: field name → message. */
  check?: (row: Row) => Record<string, string>;
}
