import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/Button';
import { Container } from '@/components/Container';
import { Seo } from '@/components/Seo';
import { UI } from '@/content/ui';

export default function NotFound() {
  return (
    <>
      <Seo page="notFound" noindex />
      <section className="relative isolate overflow-hidden bg-ink text-white on-dark">
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-hero-overlay" />
        <Container className="flex min-h-[80svh] flex-col justify-center pt-[calc(var(--spacing-header)+3rem)] pb-16">
          <p className="text-eyebrow text-primary-tint uppercase">{UI.notFound.eyebrow}</p>
          <h1 className="mt-3 max-w-3xl text-display">{UI.notFound.title}</h1>
          <p className="mt-5 max-w-xl text-lead text-white/90">{UI.notFound.body}</p>
          <div className="mt-8">
            <Button
              to="/"
              size="lg"
              variant="inverse"
              icon={<ArrowLeft aria-hidden="true" className="size-4" />}
            >
              {UI.notFound.back}
            </Button>
          </div>
        </Container>
      </section>
    </>
  );
}
