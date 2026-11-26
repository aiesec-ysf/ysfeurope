import { CTA } from '@/content/ui';
import { PageScaffold } from './PageScaffold';

export default function Partners() {
  return (
    <PageScaffold
      seo="partners"
      heroKey="partners.hero"
      ctaKey="partners.cta"
      fallbackTitle="Partners"
      cta={CTA.becomePartner}
    />
  );
}
