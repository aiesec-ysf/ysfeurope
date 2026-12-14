import { ArrowRight } from 'lucide-react';
import { linkProps } from '@/lib/links';
import { Button } from './Button';
import { Container } from './Container';

interface CTABannerProps {
  title: string;
  body?: string;
  /** Label and target (a page of the site or a full address). */
  cta: { label: string; href: string };
}

/** Purple closing band that repeats the page's primary call to action. */
export function CTABanner({ title, body, cta }: CTABannerProps) {
  return (
    <section className="relative isolate overflow-hidden bg-primary text-white on-dark">
      <div
        aria-hidden="true"
        className="absolute -top-24 -right-24 -z-10 size-80 rounded-full bg-primary-light/25 sm:size-[28rem]"
      />
      <Container className="flex flex-col gap-8 py-16 lg:flex-row lg:items-center lg:justify-between lg:py-20">
        <div className="max-w-2xl">
          <h2 className="text-h2">{title}</h2>
          {body ? <p className="mt-4 text-lead text-white">{body}</p> : null}
        </div>
        <Button
          {...linkProps(cta.href)}
          variant="inverse"
          size="lg"
          icon={<ArrowRight aria-hidden="true" className="size-4" />}
        >
          {cta.label}
        </Button>
      </Container>
    </section>
  );
}
