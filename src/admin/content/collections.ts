import { formatDay, humanize } from '../lib/format';
import type { CollectionDef, Option, Row } from './types';

const options = (values: readonly string[], labels: Record<string, string> = {}): Option[] =>
  values.map((value) => ({ value, label: labels[value] ?? humanize(value) }));

const text = (row: Row, name: string) =>
  typeof row[name] === 'string' ? (row[name] as string) : '';
const joined = (...parts: string[]) => parts.filter(Boolean).join(' · ');
const URL_HINT = 'A full address, starting with https://';

const speakers: CollectionDef = {
  table: 'speakers',
  title: 'Speakers',
  singular: 'speaker',
  description: 'Everyone on stage. The order here is the order on the site.',
  primary: 'name',
  secondary: (row) => joined(text(row, 'role'), text(row, 'organisation')),
  thumb: 'photo',
  orderable: true,
  duplicable: true,
  preview: () => '/speakers',
  fields: [
    { name: 'name', label: 'Name', type: 'text', required: true, max: 120, half: true },
    {
      name: 'slug',
      label: 'Profile address',
      type: 'slug',
      from: 'name',
      required: true,
      half: true,
      hint: 'The end of the profile link: /speakers?speaker=…',
    },
    { name: 'role', label: 'Job title', type: 'text', max: 160, half: true },
    { name: 'organisation', label: 'Organisation', type: 'text', max: 160, half: true },
    {
      name: 'photo',
      label: 'Photo',
      type: 'image',
      half: true,
      image: { bucket: 'speakers', folder: 'uploads', preset: 'portrait', aspect: 4 / 5 },
    },
    {
      name: 'organisation_logo',
      label: 'Organisation logo (square)',
      type: 'image',
      half: true,
      image: { bucket: 'speakers', folder: 'uploads/logos', preset: 'mark', aspect: 1 },
    },
    { name: 'bio', label: 'Biography', type: 'rich', max: 5000 },
    { name: 'linkedin_url', label: 'LinkedIn', type: 'url', half: true, hint: URL_HINT },
    { name: 'instagram_url', label: 'Instagram', type: 'url', half: true },
    { name: 'website_url', label: 'Website', type: 'url', half: true },
  ],
};

const partners: CollectionDef = {
  table: 'partners',
  title: 'Partners',
  singular: 'partner',
  description:
    'Logos on Home and the Partners page, grouped by tier. Main partners also appear on the Hackathon page.',
  primary: 'name',
  secondary: (row) => humanize(text(row, 'tier')),
  thumb: 'logo',
  groupBy: 'tier',
  orderable: true,
  duplicable: true,
  preview: () => '/partners',
  fields: [
    { name: 'name', label: 'Name', type: 'text', required: true, max: 120, half: true },
    {
      name: 'slug',
      label: 'Profile address',
      type: 'slug',
      from: 'name',
      required: true,
      half: true,
      hint: 'The end of the profile link: /partners?partner=…',
    },
    {
      name: 'tier',
      label: 'Tier',
      type: 'select',
      required: true,
      half: true,
      options: options(['main', 'gold', 'silver', 'community'], { main: 'Main partner' }),
    },
    {
      name: 'logo',
      label: 'Logo',
      type: 'image',
      half: true,
      image: { bucket: 'partners', folder: 'uploads', preset: 'logo' },
    },
    { name: 'description', label: 'Description', type: 'rich', max: 3000 },
    { name: 'website_url', label: 'Website', type: 'url', half: true, hint: URL_HINT },
    { name: 'linkedin_url', label: 'LinkedIn', type: 'url', half: true },
  ],
};

const packages: CollectionDef = {
  table: 'partnership_packages',
  title: 'Partnership packages',
  singular: 'package',
  description: 'The packages on the Partner with us page.',
  primary: 'name',
  secondary: (row) => joined(text(row, 'price_label'), row.is_highlighted ? 'Highlighted' : ''),
  orderable: true,
  duplicable: true,
  preview: () => '/partner-with-us',
  fields: [
    { name: 'name', label: 'Name', type: 'text', required: true, max: 80, half: true },
    {
      name: 'price_label',
      label: 'Price',
      type: 'text',
      max: 40,
      half: true,
      hint: 'E.g. “€2,500” or “On request”.',
    },
    { name: 'summary', label: 'Summary', type: 'textarea', max: 400 },
    {
      name: 'benefits',
      label: 'What is included',
      type: 'list',
      max: 200,
      hint: 'One benefit per line, up to 20.',
    },
    { name: 'is_highlighted', label: 'Highlight this package', type: 'toggle' },
  ],
};

const gallery: CollectionDef = {
  table: 'gallery_photos',
  title: 'Gallery',
  singular: 'photo',
  description: 'Photos from earlier editions, on Home.',
  primary: 'caption',
  secondary: (row) => text((row.image ?? {}) as Row, 'alt'),
  thumb: 'image',
  orderable: true,
  duplicable: false,
  preview: () => '/',
  fields: [
    {
      name: 'image',
      label: 'Photo',
      type: 'image',
      required: true,
      image: { bucket: 'gallery', folder: 'uploads', preset: 'photo' },
    },
    { name: 'caption', label: 'Caption', type: 'text', max: 300 },
  ],
};

const FAQ_PAGES: Record<string, string> = {
  general: '/',
  hackathon: '/hackathon',
  partners: '/partner-with-us',
};

const faqs: CollectionDef = {
  table: 'faqs',
  title: 'FAQs',
  singular: 'question',
  description: 'Questions and answers. General ones show on Home, the others on their page.',
  primary: 'question',
  secondary: (row) => humanize(text(row, 'category')),
  groupBy: 'category',
  orderable: true,
  duplicable: true,
  preview: (row) => FAQ_PAGES[text(row ?? { id: '' }, 'category')] ?? '/',
  fields: [
    {
      name: 'category',
      label: 'Shown on',
      type: 'select',
      required: true,
      options: [
        { value: 'general', label: 'General (Home)' },
        { value: 'hackathon', label: 'Hackathon' },
        { value: 'partners', label: 'Partners' },
      ],
    },
    { name: 'question', label: 'Question', type: 'text', required: true, max: 300 },
    { name: 'answer', label: 'Answer', type: 'rich', required: true, max: 5000 },
  ],
};

const figures: CollectionDef = {
  table: 'key_figures',
  title: 'Key figures',
  singular: 'figure',
  description: 'The numbers that count up on Home and on the Partner with us page.',
  primary: 'label',
  secondary: (row) => text(row, 'value'),
  groupBy: 'context',
  orderable: true,
  duplicable: true,
  preview: (row) => (row?.context === 'partners' ? '/partner-with-us' : '/'),
  fields: [
    {
      name: 'context',
      label: 'Shown on',
      type: 'select',
      required: true,
      options: [
        { value: 'home', label: 'Home' },
        { value: 'partners', label: 'Partner with us' },
      ],
    },
    {
      name: 'value',
      label: 'Number',
      type: 'text',
      required: true,
      max: 20,
      half: true,
      hint: 'E.g. “500+”, “40”, “3 days”.',
    },
    { name: 'label', label: 'Label', type: 'text', required: true, max: 80, half: true },
  ],
};

const testimonials: CollectionDef = {
  table: 'testimonials',
  title: 'Testimonials',
  singular: 'testimonial',
  description: 'Quotes from partners, on the Partner with us page.',
  primary: 'author_name',
  secondary: (row) => text(row, 'quote').slice(0, 90),
  thumb: 'photo',
  orderable: true,
  duplicable: true,
  preview: () => '/partner-with-us',
  fields: [
    { name: 'quote', label: 'Quote', type: 'textarea', required: true, max: 600 },
    { name: 'author_name', label: 'Name', type: 'text', required: true, max: 120, half: true },
    { name: 'author_role', label: 'Role', type: 'text', max: 120, half: true },
    { name: 'organisation', label: 'Organisation', type: 'text', max: 160, half: true },
    {
      name: 'photo',
      label: 'Photo',
      type: 'image',
      half: true,
      image: { bucket: 'partners', folder: 'uploads/testimonials', preset: 'portrait', aspect: 1 },
    },
  ],
};

const hackathon: CollectionDef = {
  table: 'hackathon_items',
  title: 'Hackathon',
  singular: 'item',
  description:
    'Steps and prizes on the Hackathon page. Timeline, rules and jury are kept but not shown at the moment.',
  primary: 'title',
  secondary: (row) => joined(humanize(text(row, 'kind')), text(row, 'subtitle')),
  thumb: 'image',
  groupBy: 'kind',
  orderable: true,
  duplicable: true,
  preview: () => '/hackathon',
  fields: [
    {
      name: 'kind',
      label: 'Kind',
      type: 'select',
      required: true,
      half: true,
      options: options(['step', 'prize', 'timeline', 'rule', 'jury'], { jury: 'Jury member' }),
    },
    { name: 'title', label: 'Title', type: 'text', required: true, max: 160, half: true },
    {
      name: 'subtitle',
      label: 'Subtitle',
      type: 'text',
      max: 120,
      hint: 'Steps: when it happens. Prizes: the amount.',
    },
    { name: 'description', label: 'Description', type: 'rich', max: 2000 },
    {
      name: 'image',
      label: 'Image',
      type: 'image',
      image: { bucket: 'site', folder: 'pages/hackathon', preset: 'portrait', aspect: 4 / 5 },
    },
  ],
};

const menus: CollectionDef = {
  table: 'nav_links',
  title: 'Menus',
  singular: 'link',
  description: 'The links in the main menu and in the footer.',
  primary: 'label',
  secondary: (row) => text(row, 'href'),
  groupBy: 'menu',
  orderable: true,
  duplicable: true,
  preview: () => '/',
  fields: [
    {
      name: 'menu',
      label: 'Menu',
      type: 'select',
      required: true,
      options: [
        { value: 'main', label: 'Main menu' },
        { value: 'footer', label: 'Footer' },
      ],
    },
    { name: 'label', label: 'Text', type: 'text', required: true, max: 60, half: true },
    {
      name: 'href',
      label: 'Link',
      type: 'link',
      required: true,
      max: 300,
      half: true,
      hint: 'A page of the site (/agenda) or a full address (https://…).',
    },
  ],
};

const cookies: CollectionDef = {
  table: 'cookie_items',
  title: 'Cookie list',
  singular: 'item',
  description:
    'What the site stores in browsers, listed in the cookie settings and on the Cookie policy page.',
  primary: 'name',
  secondary: (row) => joined(humanize(text(row, 'category')), text(row, 'duration')),
  groupBy: 'category',
  orderable: true,
  duplicable: true,
  preview: () => '/cookies',
  fields: [
    {
      name: 'category',
      label: 'Category',
      type: 'select',
      required: true,
      half: true,
      options: [
        { value: 'necessary', label: 'Strictly necessary' },
        { value: 'analytics', label: 'Analytics' },
        { value: 'external', label: 'External media' },
      ],
    },
    {
      name: 'storage',
      label: 'Stored as',
      type: 'select',
      required: true,
      half: true,
      options: options(['cookie', 'local_storage', 'session_storage', 'other']),
    },
    { name: 'name', label: 'Name', type: 'text', required: true, max: 120, half: true },
    { name: 'provider', label: 'Provider', type: 'text', max: 120, half: true },
    { name: 'purpose', label: 'Purpose', type: 'textarea', max: 500 },
    {
      name: 'duration',
      label: 'Duration',
      type: 'text',
      max: 80,
      hint: 'E.g. “6 months”, “Until the tab is closed”.',
    },
  ],
};

const dayLabel = (row: Row) =>
  joined(text(row, 'label'), row.day_date ? formatDay(String(row.day_date)) : '');

const days: CollectionDef = {
  table: 'agenda_days',
  title: 'Days',
  singular: 'day',
  description: 'The days of the forum, in date order.',
  primary: 'label',
  secondary: (row) => (row.day_date ? formatDay(String(row.day_date)) : ''),
  orderable: false,
  duplicable: false,
  sort: (a, b) => String(a.day_date).localeCompare(String(b.day_date)),
  preview: () => '/agenda',
  fields: [
    { name: 'day_date', label: 'Date', type: 'date', required: true, half: true },
    {
      name: 'label',
      label: 'Name',
      type: 'text',
      max: 80,
      half: true,
      hint: 'E.g. “Day 1 · Opening”.',
    },
  ],
};

const tracks: CollectionDef = {
  table: 'tracks',
  title: 'Tracks',
  singular: 'track',
  description:
    'Parallel tracks. Sessions without a track are for everyone. A track with sessions cannot be deleted.',
  primary: 'name',
  secondary: (row) => text(row, 'description'),
  orderable: true,
  duplicable: false,
  preview: () => '/agenda',
  fields: [
    { name: 'name', label: 'Name', type: 'text', required: true, max: 60 },
    { name: 'description', label: 'Description', type: 'textarea', max: 300 },
  ],
};

const sessions: CollectionDef = {
  table: 'sessions',
  title: 'Sessions',
  singular: 'session',
  description:
    'The programme, by day and time. Sessions in different tracks at the same time run in parallel.',
  primary: 'title',
  secondary: (row) =>
    joined(
      `${text(row, 'start_time').slice(0, 5)}${row.end_time ? `–${text(row, 'end_time').slice(0, 5)}` : ''}`,
      humanize(text(row, 'session_type')),
      text(row, 'room'),
    ),
  groupBy: 'day_id',
  orderable: false,
  duplicable: true,
  sort: (a, b) => text(a, 'start_time').localeCompare(text(b, 'start_time')),
  preview: () => '/agenda',
  check: (row): Record<string, string> =>
    row.end_time && text(row, 'end_time').slice(0, 5) <= text(row, 'start_time').slice(0, 5)
      ? { end_time: 'Ends before it starts.' }
      : {},
  fields: [
    { name: 'title', label: 'Title', type: 'text', required: true, max: 200 },
    {
      name: 'day_id',
      label: 'Day',
      type: 'relation',
      required: true,
      half: true,
      relation: { table: 'agenda_days', label: dayLabel },
    },
    {
      name: 'track_id',
      label: 'Track',
      type: 'relation',
      half: true,
      relation: { table: 'tracks', label: (row) => text(row, 'name'), none: 'Everyone (no track)' },
    },
    { name: 'start_time', label: 'Starts', type: 'time', required: true, half: true },
    { name: 'end_time', label: 'Ends', type: 'time', half: true },
    {
      name: 'session_type',
      label: 'Type',
      type: 'select',
      required: true,
      half: true,
      options: options(['keynote', 'panel', 'workshop', 'hackathon', 'networking', 'break']),
    },
    { name: 'room', label: 'Room', type: 'text', max: 80, half: true },
    { name: 'speaker_ids', label: 'Speakers', type: 'speakers' },
    { name: 'description', label: 'Description', type: 'rich', max: 2000 },
  ],
};

export const COLLECTIONS = {
  speakers,
  partners,
  packages,
  gallery,
  faqs,
  figures,
  testimonials,
  hackathon,
  menus,
  cookies,
  days,
  tracks,
  sessions,
};

export const RELATION_LABELS: Record<string, (row: Row) => string> = {
  agenda_days: dayLabel,
  tracks: (row) => text(row, 'name'),
};
