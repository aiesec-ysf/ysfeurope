import { CTA } from '@/content/ui';
import { PageScaffold } from './PageScaffold';

export default function Speakers() {
  return (
    <PageScaffold
      seo="speakers"
      heroKey="speakers.hero"
      ctaKey="speakers.cta"
      fallbackTitle="Speakers"
      cta={CTA.registerSpeakers}
    />
  );
}
