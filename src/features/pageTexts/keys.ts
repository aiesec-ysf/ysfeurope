/**
 * Every editable block of page copy. The admin panel uses the labels and `fields` to show
 * only the inputs a block actually uses.
 */
type Field = 'eyebrow' | 'title' | 'body' | 'image';

export const PAGE_TEXT_BLOCKS = {
  'home.partners': { page: 'Home', label: 'Partner strip label', fields: ['eyebrow'] },
  'home.about': {
    page: 'Home',
    label: 'About the forum',
    fields: ['eyebrow', 'title', 'body', 'image'],
  },
  'home.themes': { page: 'Home', label: 'Themes heading', fields: ['eyebrow', 'title', 'body'] },
  'home.theme_fairness': {
    page: 'Home',
    label: 'Theme 1: intergenerational fairness',
    fields: ['eyebrow', 'title', 'body'],
  },
  'home.theme_employment': {
    page: 'Home',
    label: 'Theme 2: youth employment',
    fields: ['eyebrow', 'title', 'body'],
  },
  'home.figures': { page: 'Home', label: 'Key numbers heading', fields: ['eyebrow', 'title'] },
  'home.speakers': {
    page: 'Home',
    label: 'Speakers preview heading',
    fields: ['eyebrow', 'title', 'body'],
  },
  'home.hackathon': {
    page: 'Home',
    label: 'Hackathon teaser',
    fields: ['eyebrow', 'title', 'body', 'image'],
  },
  'home.gallery': { page: 'Home', label: 'Gallery heading', fields: ['eyebrow', 'title'] },
  'home.faq': { page: 'Home', label: 'FAQ heading', fields: ['eyebrow', 'title'] },
  'home.cta': { page: 'Home', label: 'Closing banner', fields: ['title', 'body'] },
  'speakers.hero': {
    page: 'Speakers',
    label: 'Page header',
    fields: ['eyebrow', 'title', 'body', 'image'],
  },
  'speakers.cta': { page: 'Speakers', label: 'Closing banner', fields: ['title', 'body'] },
  'agenda.hero': {
    page: 'Agenda',
    label: 'Page header',
    fields: ['eyebrow', 'title', 'body', 'image'],
  },
  'agenda.cta': { page: 'Agenda', label: 'Closing banner', fields: ['title', 'body'] },
  'partners.hero': {
    page: 'Partners',
    label: 'Page header',
    fields: ['eyebrow', 'title', 'body', 'image'],
  },
  'partners.why_join': {
    page: 'Partners',
    label: 'Why partners join',
    fields: ['eyebrow', 'title', 'body', 'image'],
  },
  'partners.cta': { page: 'Partners', label: 'Closing banner', fields: ['title', 'body'] },
  'hackathon.hero': {
    page: 'Hackathon',
    label: 'Page header',
    fields: ['eyebrow', 'title', 'body', 'image'],
  },
  'hackathon.concept': {
    page: 'Hackathon',
    label: 'The concept',
    fields: ['eyebrow', 'title', 'body', 'image'],
  },
  'hackathon.steps': {
    page: 'Hackathon',
    label: 'Steps heading',
    fields: ['eyebrow', 'title', 'body'],
  },
  'hackathon.prizes': { page: 'Hackathon', label: 'Prizes heading', fields: ['eyebrow', 'title'] },
  'hackathon.partners': {
    page: 'Hackathon',
    label: 'Main partners heading',
    fields: ['eyebrow', 'title', 'body'],
  },
  // Not on the page at the moment (feedback 2026-12-02); the content is kept.
  'hackathon.timeline': {
    page: 'Hackathon',
    label: 'Timeline heading',
    fields: ['eyebrow', 'title'],
  },
  'hackathon.rules': { page: 'Hackathon', label: 'Rules heading', fields: ['eyebrow', 'title'] },
  'hackathon.jury': { page: 'Hackathon', label: 'Jury heading', fields: ['eyebrow', 'title'] },
  'hackathon.eligibility': {
    page: 'Hackathon',
    label: 'Teams and eligibility',
    fields: ['eyebrow', 'title', 'body'],
  },
  'hackathon.faq': { page: 'Hackathon', label: 'FAQ heading', fields: ['eyebrow', 'title'] },
  'hackathon.cta': { page: 'Hackathon', label: 'Closing banner', fields: ['title', 'body'] },
  'partner_with_us.hero': {
    page: 'Partner with us',
    label: 'Page header',
    fields: ['eyebrow', 'title', 'body', 'image'],
  },
  'partner_with_us.value': {
    page: 'Partner with us',
    label: 'Why partner',
    fields: ['eyebrow', 'title', 'body', 'image'],
  },
  'partner_with_us.audience': {
    page: 'Partner with us',
    label: 'Audience',
    fields: ['eyebrow', 'title', 'body'],
  },
  'partner_with_us.packages': {
    page: 'Partner with us',
    label: 'Packages heading',
    fields: ['eyebrow', 'title', 'body'],
  },
  'partner_with_us.testimonials': {
    page: 'Partner with us',
    label: 'Testimonials heading',
    fields: ['eyebrow', 'title'],
  },
  'partner_with_us.form': {
    page: 'Partner with us',
    label: 'Inquiry form intro',
    fields: ['eyebrow', 'title', 'body'],
  },
  'partner_with_us.success': {
    page: 'Partner with us',
    label: 'Inquiry sent message',
    fields: ['title', 'body'],
  },
  'register.hero': {
    page: 'Register',
    label: 'Page header',
    fields: ['eyebrow', 'title', 'body', 'image'],
  },
  'register.success': {
    page: 'Register',
    label: 'Registration success message',
    fields: ['title', 'body'],
  },
  'register.info': {
    page: 'Register',
    label: 'Who can join (next to the form)',
    fields: ['eyebrow', 'title', 'body'],
  },
  'privacy.page': {
    page: 'Privacy policy',
    label: 'The policy (headings with ## , lists with - )',
    fields: ['title', 'body'],
  },
  'cookies.page': {
    page: 'Cookie policy',
    label: 'The policy, above the list of what is stored (headings with ## , lists with - )',
    fields: ['title', 'body'],
  },
  // Search results and link previews: title (empty = the site name alone), description
  // (body) and preview image, per page.
  'seo.home': {
    page: 'Search and link previews',
    label: 'Home',
    fields: ['title', 'body', 'image'],
  },
  'seo.speakers': {
    page: 'Search and link previews',
    label: 'Speakers',
    fields: ['title', 'body', 'image'],
  },
  'seo.agenda': {
    page: 'Search and link previews',
    label: 'Agenda',
    fields: ['title', 'body', 'image'],
  },
  'seo.partners': {
    page: 'Search and link previews',
    label: 'Partners',
    fields: ['title', 'body', 'image'],
  },
  'seo.hackathon': {
    page: 'Search and link previews',
    label: 'Hackathon',
    fields: ['title', 'body', 'image'],
  },
  'seo.partner_with_us': {
    page: 'Search and link previews',
    label: 'Partner with us',
    fields: ['title', 'body', 'image'],
  },
  'seo.register': {
    page: 'Search and link previews',
    label: 'Register',
    fields: ['title', 'body', 'image'],
  },
  'seo.privacy': {
    page: 'Search and link previews',
    label: 'Privacy policy',
    fields: ['title', 'body', 'image'],
  },
  'seo.cookies': {
    page: 'Search and link previews',
    label: 'Cookie policy',
    fields: ['title', 'body', 'image'],
  },
  'seo.not_found': {
    page: 'Search and link previews',
    label: 'Page not found',
    fields: ['title', 'body', 'image'],
  },
} as const satisfies Record<string, { page: string; label: string; fields: readonly Field[] }>;

export type PageTextKey = keyof typeof PAGE_TEXT_BLOCKS;
