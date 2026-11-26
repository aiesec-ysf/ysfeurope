import type { ImgHTMLAttributes } from 'react';
import { defaultSrc, srcSetFor } from '@/lib/images';
import type { ImageAsset } from '@/lib/types';

type NativeProps = Omit<
  ImgHTMLAttributes<HTMLImageElement>,
  'src' | 'srcSet' | 'sizes' | 'width' | 'height' | 'alt' | 'loading' | 'decoding'
>;

export interface ImgProps extends NativeProps {
  image: Pick<ImageAsset, 'bucket' | 'path' | 'widths' | 'width' | 'height' | 'alt'>;
  /** Rendered width per breakpoint, e.g. "(min-width: 1024px) 560px, 100vw". */
  sizes: string;
  /** Above-the-fold images: load immediately with high priority (LCP candidates). */
  priority?: boolean;
  /** Overrides the stored alt text; pass '' for purely decorative images. */
  alt?: string;
}

/**
 * Responsive WebP image from Supabase Storage with explicit dimensions (no layout shift),
 * lazy loading below the fold and async decoding.
 */
export function Img({ image, sizes, priority = false, alt, ...rest }: ImgProps) {
  // React 18 doesn't know `fetchPriority`; the lowercase attribute is passed through as-is.
  const priorityAttrs = priority
    ? ({ fetchpriority: 'high' } as Record<string, string>)
    : undefined;
  // Attribute order matters in React 18: loading/sizes/srcset must be set before src,
  // otherwise the browser may start downloading the fallback src eagerly.
  return (
    <img
      loading={priority ? 'eager' : 'lazy'}
      decoding={priority ? 'auto' : 'async'}
      {...priorityAttrs}
      width={image.width}
      height={image.height}
      alt={alt ?? image.alt}
      sizes={sizes}
      srcSet={srcSetFor(image.bucket, image.path, image.widths)}
      src={defaultSrc(image)}
      {...rest}
    />
  );
}
