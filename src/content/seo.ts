/**
 * Default page titles and descriptions. These are baked into the prerendered HTML so that
 * search engines and link previews (WhatsApp, LinkedIn…) have them without running JavaScript.
 */
export const SITE_NAME = 'YouthSpeak Forum Europe';

export const PAGE_SEO = {
  home: {
    path: '/',
    title: '',
    description:
      'Two days on intergenerational fairness in policy making and youth employment, with a hackathon every participant takes part in. Free for young people aged 18 to 30.',
  },
  speakers: {
    path: '/speakers',
    title: 'Speakers',
    description:
      'Meet the policymakers, researchers, employers and young changemakers speaking at YouthSpeak Forum Europe.',
  },
  agenda: {
    path: '/agenda',
    title: 'Agenda',
    description:
      'The programme of YouthSpeak Forum Europe: sessions for everyone, parallel tracks and the hackathon, day by day.',
  },
  partners: {
    path: '/partners',
    title: 'Partners',
    description: 'The companies and organisations that make YouthSpeak Forum Europe possible.',
  },
  hackathon: {
    path: '/hackathon',
    title: 'The Hackathon',
    description:
      'Every participant joins a team of five to tackle a real challenge on fair policy or youth employment. Win cash prizes, internships, goodies and mentoring.',
  },
  partnerWithUs: {
    path: '/partner-with-us',
    title: 'Partner with us',
    description:
      'Meet 200+ motivated young people from across Europe. Explore our partnership packages and get in touch.',
  },
  register: {
    path: '/register',
    title: 'Register',
    description:
      'Register for free for YouthSpeak Forum Europe, hackathon included. Sign up alone, as a group or as a full team of five.',
  },
  privacy: {
    path: '/privacy',
    title: 'Privacy policy',
    description: 'How YouthSpeak Forum Europe collects, uses and protects your personal data.',
  },
  cookies: {
    path: '/cookies',
    title: 'Cookie policy',
    description:
      'What YouthSpeak Forum Europe stores in your browser, why, and how to change your choice.',
  },
  notFound: {
    path: '/404',
    title: 'Page not found',
    description: 'This page does not exist.',
  },
} as const;

export type PageSeoKey = keyof typeof PAGE_SEO;
