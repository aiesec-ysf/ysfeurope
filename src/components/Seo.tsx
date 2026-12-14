import { Helmet } from 'react-helmet-async';
import { PAGE_SEO, type PageSeoKey } from '@/content/seo';
import { useSiteName } from '@/features/content/useT';
import type { PageTextKey } from '@/features/pageTexts/keys';
import { usePageText } from '@/features/pageTexts/usePageText';
import { useEventSettings } from '@/features/settings/useEventSettings';
import { env } from '@/lib/env';
import { imageUrl } from '@/lib/images';
import type { ImageAsset } from '@/lib/types';

interface SeoProps {
  page: PageSeoKey;
  /** Overrides the page's title (e.g. with a speaker's name). */
  title?: string;
  description?: string;
  noindex?: boolean;
}

/** seo.ts names pages in camelCase; their editable texts are `seo.partner_with_us` etc. */
const seoTextKey = (page: PageSeoKey) =>
  `seo.${page.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`)}` as PageTextKey;

const largestUrl = (image: ImageAsset) =>
  imageUrl(image.bucket, image.path, Math.max(...image.widths));

/**
 * Title, description, canonical URL and link-preview (Open Graph) tags for one page, all
 * editable in the admin: the page's `seo.<page>` text first, then the site defaults, then the
 * built-in copy. index.html carries the same defaults for crawlers that run no JavaScript.
 */
export function Seo({ page, title, description, noindex = false }: SeoProps) {
  const siteName = useSiteName();
  const { data: text } = usePageText(seoTextKey(page));
  const { data: settings } = useEventSettings();
  const defaults = PAGE_SEO[page];

  const pageTitle = title ?? text?.title ?? defaults.title;
  const fullTitle = pageTitle ? `${pageTitle} · ${siteName}` : siteName;
  const desc = description ?? (text?.body || settings?.seo_description || defaults.description);
  const url = env.siteUrl
    ? `${env.siteUrl}${defaults.path === '/' ? '/' : defaults.path}`
    : undefined;
  const image = text?.image ?? settings?.og_image ?? null;
  const ogImage = image ? largestUrl(image) : `${env.siteUrl}/brand/og-image.jpg`;
  const hidden = noindex || env.appEnv === 'staging';

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={desc} />
      {url && !hidden ? <link rel="canonical" href={url} /> : null}
      {hidden ? <meta name="robots" content="noindex, nofollow" /> : null}
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content={siteName} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={desc} />
      {url ? <meta property="og:url" content={url} /> : null}
      <meta property="og:image" content={ogImage} />
      {image ? null : <meta property="og:image:width" content="1200" />}
      {image ? null : <meta property="og:image:height" content="630" />}
      {image?.alt ? <meta property="og:image:alt" content={image.alt} /> : null}
      <meta name="twitter:card" content="summary_large_image" />
    </Helmet>
  );
}
