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
  registration_closed_message: string;
  hackathon_open: boolean;
  hackathon_closed_message: string;
  organiser_name: string;
  contact_email: string;
  instagram_url: string;
  linkedin_url: string;
  facebook_url: string;
  privacy_policy_url: string;
}

export interface Speaker {
  id: string;
  slug: string;
  name: string;
  role: string;
  organisation: string;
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

export interface AgendaSession {
  id: string;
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

export const PARTNER_TIERS = ['main', 'gold', 'silver', 'community'] as const;
export type PartnerTier = (typeof PARTNER_TIERS)[number];

export interface Partner {
  id: string;
  name: string;
  tier: PartnerTier;
  website_url: string;
  logo: ImageAsset | null;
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

export type HackathonItemKind = 'timeline' | 'prize' | 'rule' | 'jury';

export interface HackathonItem {
  id: string;
  kind: HackathonItemKind;
  title: string;
  subtitle: string;
  description: string;
  image: ImageAsset | null;
}
