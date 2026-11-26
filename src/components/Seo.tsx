import { Helmet } from 'react-helmet-async';
import { PAGE_SEO, SITE_NAME, type PageSeoKey } from '@/content/seo';
import { env } from '@/lib/env';

interface SeoProps {
  page: PageSeoKey;
  /** Overrides the default title (e.g. with the event name from the database). */
  title?: string;
  description?: string;
  noindex?: boolean;
}

/** Title, description, canonical URL and Open Graph tags for one page. */
export function Seo({ page, title, description, noindex = false }: SeoProps) {
  const defaults = PAGE_SEO[page];
  const pageTitle = title ?? defaults.title;
  const fullTitle = pageTitle ? `${pageTitle} · ${SITE_NAME}` : SITE_NAME;
  const desc = description ?? defaults.description;
  const url = env.siteUrl
    ? `${env.siteUrl}${defaults.path === '/' ? '/' : defaults.path}`
    : undefined;
  const ogImage = `${env.siteUrl}/brand/og-image.jpg`;
  const hidden = noindex || env.appEnv === 'staging';

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={desc} />
      {url && !hidden ? <link rel="canonical" href={url} /> : null}
      {hidden ? <meta name="robots" content="noindex, nofollow" /> : null}
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={desc} />
      {url ? <meta property="og:url" content={url} /> : null}
      <meta property="og:image" content={ogImage} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta name="twitter:card" content="summary_large_image" />
    </Helmet>
  );
}
