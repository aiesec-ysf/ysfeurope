import type { ReactNode } from 'react';
import type { PageText } from '@/lib/types';
import { Container } from './Container';
import { Img } from './Img';
import { SkeletonText } from './Skeleton';

interface PageHeroProps {
  text: PageText | null | undefined;
  isLoading: boolean;
  /** Shown as the H1 if the page text has no title (or isn't published). */
  fallbackTitle: string;
  /** The page's primary call to action: visible above the fold on every device. */
  cta?: ReactNode;
}

/** Hero for inner pages: photo, dark gradient, eyebrow, H1, intro and the primary CTA. */
export function PageHero({ text, isLoading, fallbackTitle, cta }: PageHeroProps) {
  return (
    <section className="relative isolate overflow-hidden bg-ink text-white on-dark">
      {text?.image ? (
        <Img
          image={text.image}
          alt=""
          sizes="100vw"
          priority
          className="absolute inset-0 -z-20 size-full object-cover"
        />
      ) : null}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-hero-overlay" />
      <Container className="flex min-h-[26rem] flex-col justify-end pt-[calc(var(--spacing-header)+var(--announcement-height,0px)+3rem)] pb-12 sm:min-h-[30rem] lg:min-h-[34rem] lg:pb-20">
        <div className="max-w-3xl">
          {isLoading ? (
            <>
              <SkeletonText lines={1} tone="dark" className="w-32 text-eyebrow" />
              <SkeletonText lines={2} tone="dark" className="mt-4 text-display" />
              <SkeletonText lines={2} tone="dark" className="mt-6 text-lead" />
            </>
          ) : (
            <>
              {text?.eyebrow ? (
                <p className="text-eyebrow text-primary-tint uppercase">{text.eyebrow}</p>
              ) : null}
              <h1 className="mt-3 text-display">{text?.title || fallbackTitle}</h1>
              {text?.body ? (
                <p className="mt-5 max-w-2xl text-lead text-white/90">{text.body}</p>
              ) : null}
            </>
          )}
          {cta ? <div className="mt-8">{cta}</div> : null}
        </div>
      </Container>
    </section>
  );
}
