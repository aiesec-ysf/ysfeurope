import { CTA } from '@/content/ui';
import { PageScaffold } from './PageScaffold';

export default function HackathonApply() {
  return (
    <PageScaffold
      seo="hackathonApply"
      heroKey="hackathon_apply.hero"
      fallbackTitle="Apply for the hackathon"
      cta={CTA.applyHackathon}
    />
  );
}
