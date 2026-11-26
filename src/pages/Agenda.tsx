import { CTA } from '@/content/ui';
import { PageScaffold } from './PageScaffold';

export default function Agenda() {
  return (
    <PageScaffold
      seo="agenda"
      heroKey="agenda.hero"
      ctaKey="agenda.cta"
      fallbackTitle="Agenda"
      cta={CTA.saveSpot}
    />
  );
}
