import { CTA } from '@/content/ui';
import { PageScaffold } from './PageScaffold';

export default function PartnerWithUs() {
  return (
    <PageScaffold
      seo="partnerWithUs"
      heroKey="partner_with_us.hero"
      fallbackTitle="Partner with us"
      cta={CTA.sendInquiry}
    />
  );
}
