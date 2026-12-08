/** Domain types shared by the public site and the admin panel. */

export type Bucket = 'speakers' | 'partners' | 'gallery' | 'site';

/**
 * An uploaded image. Files live at `<bucket>/<path>-<width>.webp`, one per entry in `widths`.
 * `width`/`height` are the dimensions of the largest file (used for aspect ratio, no CLS).
 */
export interface ImageAsset {
  bucket: Bucket;
  path: string;
  widths: number[];
  width: number;
  height: number;
  alt: string;
  /** Hero only: portrait crop served to phones. */
  portrait?: { path: string; widths: number[]; width: number; height: number };
  /** Hero only: focal point (0–1) used for cropping and object-position. */
  focal?: { x: number; y: number };
}

/** A co-organising entity, e.g. AIESEC in Belgium. */
export interface Organiser {
  name: string;
  url?: string;
}

export interface EventSettings {
  event_name: string;
  hero_eyebrow: string;
  hero_text: string;
  hero_image: ImageAsset | null;
  starts_at: string | null;
  ends_at: string | null;
  timezone: string;
  city: string;
  venue_name: string;
  venue_address: string;
  venue_map_url: string;
  registration_open: boolean;
  /** Short line under the main Register button. */
  registration_note: string;
  registration_closed_message: string;
  hackathon_open: boolean;
  hackathon_closed_message: string;
  organisers: Organiser[];
  contact_email: string;
  instagram_url: string;
  linkedin_url: string;
  facebook_url: string;
  /** Empty: the site's own /privacy page. */
  privacy_policy_url: string;
  /** Short name used in page titles ("Speakers · <site name>"). */
  site_name: string;
  /** Default search and link-preview description. */
  seo_description: string;
  /** Default link-preview image; null = the bundled /brand/og-image.jpg. */
  og_image: ImageAsset | null;
  /** Most active registrations; null = no limit. */
  capacity: number | null;
  /** At capacity: true = new registrations join the waitlist, false = the form closes. */
  waitlist_enabled: boolean;
  /** Allowed ages on the first day of the event. */
  min_age: number;
  max_age: number;
  announcement_enabled: boolean;
  announcement_text: string;
  announcement_link: string;
  consent_policy_version: number;
  consent_reprompt_months: number;
}

/** Whether the public registration form is open, full, and offers a waitlist. */
export interface RegistrationState {
  open: boolean;
  full: boolean;
  waitlist: boolean;
}

export type NavMenu = 'main' | 'footer';

/** A menu link: a page of the site ("/agenda") or a full address. */
export interface NavLinkItem {
  id: string;
  menu: NavMenu;
  label: string;
  href: string;
}

export type CookieCategory = 'necessary' | 'analytics' | 'external';

/** Something the site stores in the browser, as listed in the cookie banner. */
export interface CookieItem {
  id: string;
  category: CookieCategory;
  name: string;
  provider: string;
  storage: 'cookie' | 'local_storage' | 'session_storage' | 'other';
  purpose: string;
  duration: string;
}

export interface Speaker {
  id: string;
  slug: string;
  name: string;
  /** Job title. */
  role: string;
  organisation: string;
  /** Square logo of the organisation. */
  organisation_logo: ImageAsset | null;
  bio: string;
  photo: ImageAsset | null;
  linkedin_url: string;
  instagram_url: string;
  website_url: string;
}

export type SpeakerSummary = Pick<
  Speaker,
  'id' | 'slug' | 'name' | 'role' | 'organisation' | 'photo'
>;

export const SESSION_TYPES = [
  'keynote',
  'panel',
  'workshop',
  'hackathon',
  'networking',
  'break',
] as const;
export type SessionType = (typeof SESSION_TYPES)[number];

/** A parallel track. Sessions without a track are for everyone. */
export interface Track {
  id: string;
  name: string;
  description: string;
}

export interface AgendaSession {
  id: string;
  /** null: a session for everyone. */
  track_id: string | null;
  start_time: string;
  end_time: string | null;
  title: string;
  description: string;
  session_type: SessionType;
  room: string;
  speakers: SpeakerSummary[];
}

export interface AgendaDay {
  id: string;
  day_date: string;
  label: string;
  sessions: AgendaSession[];
}

export interface Agenda {
  /** Published tracks in display order. */
  tracks: Track[];
  days: AgendaDay[];
}

export const PARTNER_TIERS = ['main', 'gold', 'silver', 'community'] as const;
export type PartnerTier = (typeof PARTNER_TIERS)[number];

export interface Partner {
  id: string;
  /** URL key: /partners?partner=<slug>. */
  slug: string;
  name: string;
  tier: PartnerTier;
  website_url: string;
  linkedin_url: string;
  logo: ImageAsset | null;
  /** Plain text; the first paragraph is the short version on cards. */
  description: string;
}

export interface GalleryPhoto {
  id: string;
  image: ImageAsset;
  caption: string;
}

export type FaqCategory = 'general' | 'hackathon' | 'partners';

export interface Faq {
  id: string;
  category: FaqCategory;
  question: string;
  answer: string;
}

export interface PartnershipPackage {
  id: string;
  name: string;
  price_label: string;
  summary: string;
  benefits: string[];
  is_highlighted: boolean;
}

export interface PageText {
  key: string;
  eyebrow: string;
  title: string;
  body: string;
  image: ImageAsset | null;
  /** Section-specific extra fields. */
  data: Record<string, unknown>;
  /** Last change, e.g. for "Last updated on …". */
  updated_at?: string;
}

export type KeyFigureContext = 'home' | 'partners';

export interface KeyFigure {
  id: string;
  context: KeyFigureContext;
  value: string;
  label: string;
}

export interface Testimonial {
  id: string;
  quote: string;
  author_name: string;
  author_role: string;
  organisation: string;
  photo: ImageAsset | null;
}

export type HackathonItemKind = 'step' | 'timeline' | 'prize' | 'rule' | 'jury';

export interface HackathonItem {
  id: string;
  kind: HackathonItemKind;
  title: string;
  subtitle: string;
  description: string;
  image: ImageAsset | null;
}

/** A session as `site_content()` returns it: speakers by id, in order. */
export interface ContentSession extends Omit<AgendaSession, 'speakers'> {
  speaker_ids: string[];
}

export interface ContentAgendaDay extends Omit<AgendaDay, 'sessions'> {
  sessions: ContentSession[];
}

/**
 * Everything the public site shows, as returned in one request by the Supabase function
 * `site_content()`. Only published content; drafts are never included.
 */
export interface SiteContent {
  /** Goes up with every content change. */
  version: number;
  settings: EventSettings;
  registration: RegistrationState;
  /** Interface copy by key; a missing key uses the default in src/content/strings.ts. */
  strings: Record<string, string>;
  /** Page sections by key (`page.block`). */
  texts: Record<string, Omit<PageText, 'key'>>;
  nav: NavLinkItem[];
  speakers: Speaker[];
  tracks: Track[];
  agenda: ContentAgendaDay[];
  partners: Partner[];
  packages: PartnershipPackage[];
  gallery: GalleryPhoto[];
  faqs: Faq[];
  figures: KeyFigure[];
  testimonials: Testimonial[];
  hackathon: HackathonItem[];
  cookies: CookieItem[];
}
