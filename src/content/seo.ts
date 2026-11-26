/**
 * Default page titles and descriptions. These are baked into the prerendered HTML so that
 * search engines and link previews (WhatsApp, LinkedIn…) have them without running JavaScript.
 */
export const SITE_NAME = 'Regional YouthSpeak Forum';

export const PAGE_SEO = {
  home: {
    path: '/',
    title: '',
    description:
      'Two days of keynotes, workshops and a 24-hour hackathon where young people and leaders shape the future together. Free for students and young professionals.',
  },
  speakers: {
    path: '/speakers',
    title: 'Speakers',
    description:
      'Meet the founders, researchers, policymakers and changemakers speaking at the Regional YouthSpeak Forum.',
  },
  agenda: {
    path: '/agenda',
    title: 'Agenda',
    description:
      'The full programme of the Regional YouthSpeak Forum: keynotes, panels, workshops and the hackathon, day by day.',
  },
  partners: {
    path: '/partners',
    title: 'Partners',
    description:
      'The companies and organisations that make the Regional YouthSpeak Forum possible.',
  },
  hackathon: {
    path: '/hackathon',
    title: 'The Hackathon',
    description:
      '24 hours, real challenges from our partners and an expert jury. Apply alone or with your team, no coding experience needed.',
  },
  partnerWithUs: {
    path: '/partner-with-us',
    title: 'Partner with us',
    description:
      'Meet hundreds of motivated students and young professionals. Explore our partnership packages and get in touch.',
  },
  register: {
    path: '/register',
    title: 'Register',
    description:
      'Register for free for the Regional YouthSpeak Forum. It takes less than a minute.',
  },
  hackathonApply: {
    path: '/hackathon/apply',
    title: 'Apply for the hackathon',
    description: 'Apply for the YouthSpeak Forum hackathon, alone or with your team.',
  },
  notFound: {
    path: '/404',
    title: 'Page not found',
    description: 'This page does not exist.',
  },
} as const;

export type PageSeoKey = keyof typeof PAGE_SEO;
