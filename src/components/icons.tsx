import { useId, type ReactNode, type SVGProps } from 'react';

/*
 * Social icons. lucide-react v1 removed brand icons, so the outline ones reproduce the lucide
 * drawings (ISC licence, https://lucide.dev) to keep the same stroke style as the other icons.
 */

const base: SVGProps<SVGSVGElement> = {
  xmlns: 'http://www.w3.org/2000/svg',
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
};

export function InstagramIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props}>
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

export function LinkedinIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props}>
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect width="4" height="12" x="2" y="9" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  );
}

export function FacebookIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props}>
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

/*
 * Square icons for profile links on speaker and partner cards (feedback 2026-12-02: LinkedIn as
 * Font Awesome's "linkedin-square"). All three share Font Awesome's 448 × 512 grid, so they line
 * up at the same CSS size.
 */

const square: SVGProps<SVGSVGElement> = {
  xmlns: 'http://www.w3.org/2000/svg',
  viewBox: '0 0 448 512',
  fill: 'currentColor',
  'aria-hidden': true,
};

/**
 * Font Awesome Free 6 "linkedin" (called "linkedin-square" in version 4), unchanged.
 * Font Awesome Free icons: CC BY 4.0, https://fontawesome.com/license/free
 */
export function LinkedinSquareIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...square} {...props}>
      <path d="M416 32H31.9C14.3 32 0 46.5 0 64.3v383.4C0 465.5 14.3 480 31.9 480H416c17.6 0 32-14.5 32-32.3V64.3c0-17.8-14.4-32.3-32-32.3zM135.4 416H69V202.2h66.5V416zm-33.2-243c-21.3 0-38.5-17.3-38.5-38.5S80.9 96 102.2 96c21.2 0 38.5 17.3 38.5 38.5 0 21.3-17.2 38.5-38.5 38.5zm282.1 243h-66.4V312c0-24.8-.5-56.7-34.5-56.7-34.6 0-39.9 27-39.9 54.9V416h-66.4V202.2h63.7v29.2h.9c8.9-16.8 30.6-34.5 62.9-34.5 67.2 0 79.7 44.3 79.7 101.9V416z" />
    </svg>
  );
}

/**
 * The same filled rounded square as the LinkedIn icon, with a lucide drawing (24-unit grid)
 * cut out of it, so the background shows through like the "in" of the LinkedIn icon.
 */
function SquareGlyph({ children, ...props }: SVGProps<SVGSVGElement> & { children: ReactNode }) {
  // Each icon needs its own mask id; React's ids contain colons, which are dropped here.
  const maskId = `square-glyph-${useId().replace(/:/g, '')}`;
  return (
    <svg {...square} {...props}>
      <mask id={maskId}>
        <rect y="32" width="448" height="448" rx="32" fill="#fff" />
        <g
          transform="translate(224 256) scale(14.5) translate(-12 -12)"
          fill="none"
          stroke="#000"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {children}
        </g>
      </mask>
      <rect y="32" width="448" height="448" rx="32" mask={`url(#${maskId})`} />
    </svg>
  );
}

export function InstagramSquareIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <SquareGlyph {...props}>
      <rect width="18" height="18" x="3" y="3" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <path d="M17 7h.01" />
    </SquareGlyph>
  );
}

/** A website link: lucide's globe cut out of the square. */
export function GlobeSquareIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <SquareGlyph {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 3a13 13 0 0 0 0 18 13 13 0 0 0 0-18" />
      <path d="M3 12h18" />
    </SquareGlyph>
  );
}
