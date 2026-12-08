import {
  CalendarDays,
  ChartColumn,
  Cookie,
  FileText,
  Handshake,
  Hash,
  History,
  Image,
  Images,
  Inbox,
  LayoutDashboard,
  Menu,
  Mic,
  Package,
  CircleHelp,
  Quote,
  Settings,
  Trophy,
  Type,
  Users,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Extra words the command palette matches. */
  keywords?: string;
  /** The key after "g" that jumps here (g d = Dashboard). */
  go?: string;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

/** The sidebar, in the order of the site's work: overview, content, people, system. */
export const NAV: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, go: 'd', keywords: 'home kpi' },
      {
        to: '/admin/analytics',
        label: 'Analytics',
        icon: ChartColumn,
        go: 'a',
        keywords: 'visitors traffic stats pages',
      },
    ],
  },
  {
    label: 'Content',
    items: [
      {
        to: '/admin/content',
        label: 'Pages',
        icon: FileText,
        go: 'c',
        keywords: 'texts sections home hero seo privacy',
      },
      { to: '/admin/speakers', label: 'Speakers', icon: Mic },
      {
        to: '/admin/agenda',
        label: 'Agenda',
        icon: CalendarDays,
        keywords: 'sessions days tracks programme',
      },
      {
        to: '/admin/partners',
        label: 'Partners',
        icon: Handshake,
        keywords: 'sponsors',
      },
      {
        to: '/admin/packages',
        label: 'Packages',
        icon: Package,
        keywords: 'partnership',
      },
      { to: '/admin/gallery', label: 'Gallery', icon: Images, keywords: 'photos' },
      { to: '/admin/faqs', label: 'FAQs', icon: CircleHelp, keywords: 'questions' },
      {
        to: '/admin/figures',
        label: 'Key figures',
        icon: Hash,
        keywords: 'numbers stats',
      },
      { to: '/admin/testimonials', label: 'Testimonials', icon: Quote },
      {
        to: '/admin/hackathon',
        label: 'Hackathon',
        icon: Trophy,
        keywords: 'steps prizes rules jury',
      },
      {
        to: '/admin/menus',
        label: 'Menus',
        icon: Menu,
        keywords: 'navigation links footer',
      },
      {
        to: '/admin/copy',
        label: 'Interface text',
        icon: Type,
        keywords: 'buttons labels strings messages',
      },
      {
        to: '/admin/cookies',
        label: 'Cookie list',
        icon: Cookie,
        keywords: 'consent banner storage',
      },
    ],
  },
  {
    label: 'People',
    items: [
      {
        to: '/admin/registrations',
        label: 'Registrations',
        icon: Users,
        go: 'r',
        keywords: 'participants attendees sign-ups',
      },
      {
        to: '/admin/inquiries',
        label: 'Partnership inquiries',
        icon: Inbox,
        go: 'i',
        keywords: 'partners leads companies',
      },
    ],
  },
  {
    label: 'System',
    items: [
      {
        to: '/admin/media',
        label: 'Media library',
        icon: Image,
        go: 'm',
        keywords: 'images uploads',
      },
      {
        to: '/admin/settings',
        label: 'Settings',
        icon: Settings,
        go: 's',
        keywords: 'event site team invites gdpr',
      },
      {
        to: '/admin/activity',
        label: 'Activity log',
        icon: History,
        go: 'l',
        keywords: 'history changes revert',
      },
    ],
  },
];

export const ALL_NAV = NAV.flatMap((group) => group.items);
