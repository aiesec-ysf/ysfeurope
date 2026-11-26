import { CTA } from '@/content/ui';
import { PageScaffold } from './PageScaffold';

export default function Register() {
  return (
    <PageScaffold
      seo="register"
      heroKey="register.hero"
      fallbackTitle="Register"
      cta={CTA.register}
    />
  );
}
