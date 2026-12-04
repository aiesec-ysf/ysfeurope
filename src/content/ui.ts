/**
 * Interface copy: navigation, button labels, empty and error states.
 * Event content (texts, people, dates, images) is NOT here — it all comes from Supabase.
 */

export const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/speakers', label: 'Speakers' },
  { to: '/agenda', label: 'Agenda' },
  { to: '/hackathon', label: 'Hackathon' },
  { to: '/partners', label: 'Partners' },
] as const;

/** Primary call to action per page (from the brief). Registration includes the hackathon. */
export const CTA = {
  register: { label: 'Register now', to: '/register' },
  /** Header button for companies, next to Register. */
  partnerWithUs: { label: 'Partner with us', to: '/partner-with-us' },
  registerSpeakers: { label: 'Register to hear them live', to: '/register' },
  saveSpot: { label: 'Save your spot', to: '/register' },
  becomePartner: { label: 'Become a partner', to: '/partner-with-us' },
  joinHackathon: { label: 'Join the hackathon', to: '/register' },
  sendInquiry: { label: 'Send partnership inquiry', to: '/partner-with-us#inquiry' },
} as const;

export const UI = {
  skipToContent: 'Skip to content',
  openMenu: 'Open menu',
  closeMenu: 'Close menu',
  mainNav: 'Main navigation',
  footerNav: 'Footer navigation',
  registerShort: 'Register',
  close: 'Close',
  loadError: "We couldn't load this part of the page.",
  retry: 'Try again',
  countdownLabel: 'The forum starts in',
  countdownUnits: { days: 'Days', hours: 'Hours', minutes: 'Minutes', seconds: 'Seconds' },
  happeningNow: 'Happening now',
  seeAllSpeakers: 'Meet all speakers',
  speakers: {
    all: 'All speakers',
    viewProfile: 'View full profile',
    onLinkedin: (name: string) => `${name} on LinkedIn`,
    onInstagram: (name: string) => `${name} on Instagram`,
    website: (name: string) => `Website of ${name}`,
    speakingAt: 'Speaking at',
    fullAgenda: 'See the full agenda',
  },
  partner: {
    viewDetails: 'View details',
    onLinkedin: (name: string) => `${name} on LinkedIn`,
    website: (name: string) => `Website of ${name}`,
    /** One partner's tier, above its name in the profile. */
    tier: {
      main: 'Main partner',
      gold: 'Gold partner',
      silver: 'Silver partner',
      community: 'Community partner',
    },
  },
  howHackathonWorks: 'How the hackathon works',
  whatYouCanWin: 'What you can win',
  partners: 'Partners',
  openInMaps: 'Open in maps',
  previousPhoto: 'Previous photo',
  nextPhoto: 'Next photo',
  viewPhoto: 'View photo',
  photoOf: (current: number, total: number) => `Photo ${current} of ${total}`,
  empty: {
    speakers: 'Speakers will be announced soon.',
    agenda: 'The programme will be published soon.',
    partners: 'Partners will be announced soon.',
    gallery: 'Photos will follow after the event.',
    faq: 'Questions and answers will be added soon.',
  },
  agendaDays: 'Agenda days',
  agenda: {
    everyone: 'Everyone',
    tracks: 'Tracks',
    parallel: (count: number) => `${count} sessions at the same time`,
    day: 'Day',
    allTracks: 'All tracks',
    types: 'Session type',
    allTypes: 'All types',
    noMatch: 'No sessions match these filters on this day.',
    showAll: 'Show all sessions',
    programmeFor: (day: string) => `Programme for ${day}`,
  },
  sessionTypes: {
    keynote: 'Keynote',
    panel: 'Panel',
    workshop: 'Workshop',
    hackathon: 'Hackathon',
    networking: 'Networking',
    break: 'Break',
  },
  partnerTiers: {
    main: 'Main partners',
    gold: 'Gold partners',
    silver: 'Silver partners',
    community: 'Community partners',
  },
  footer: {
    organisedBy: 'Organised by',
    coOrganisedBy: 'Co-organised by',
    contact: 'Contact',
    follow: 'Follow us',
    explore: 'Explore',
    takePart: 'Take part',
    rights: 'All rights reserved.',
  },
  notFound: {
    eyebrow: 'Error 404',
    title: 'This page does not exist',
    body: 'The link may be broken, or the page may have moved.',
    back: 'Back to the homepage',
  },
} as const;
