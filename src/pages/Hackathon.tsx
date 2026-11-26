import { CTA } from '@/content/ui';
import { PageScaffold } from './PageScaffold';

export default function Hackathon() {
  return (
    <PageScaffold
      seo="hackathon"
      heroKey="hackathon.hero"
      ctaKey="hackathon.cta"
      fallbackTitle="The Hackathon"
      cta={CTA.applyHackathon}
    />
  );
}
