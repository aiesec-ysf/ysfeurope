import { ArrowRight, Mail } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/Button';
import { PageHero } from '@/components/PageHero';
import { Reveal } from '@/components/Reveal';
import { RichText } from '@/components/RichText';
import { Section } from '@/components/Section';
import { Seo } from '@/components/Seo';
import { SplitLayout } from '@/components/SplitLayout';
import { TextHeading } from '@/components/TextHeading';
import { useCta, useT } from '@/features/content/useT';
import { FiguresList } from '@/features/keyFigures/FiguresList';
import { useKeyFigures } from '@/features/keyFigures/useKeyFigures';
import { usePageText } from '@/features/pageTexts/usePageText';
import { InquiryForm } from '@/features/partners/InquiryForm';
import { PackageCards } from '@/features/partners/PackageCards';
import { TestimonialCards } from '@/features/partners/TestimonialCards';
import { usePackages, useTestimonials } from '@/features/partners/usePartners';
import { useEventSettings } from '@/features/settings/useEventSettings';
import { linkProps } from '@/lib/links';

/** Why partner: text with highlights next to a photo. */
function ValueSection() {
  const text = usePageText('partner_with_us.value');
  if (!text.data) return null;
  return (
    <Section decor="waves">
      <SplitLayout image={text.data.image} isLoading={false}>
        <Reveal>
          <TextHeading text={text.data} isLoading={false} withBody={false} />
          {text.data.body ? <RichText text={text.data.body} className="mt-6 text-muted" /> : null}
        </Reveal>
      </SplitLayout>
    </Section>
  );
}

/** Who partners meet, in numbers. */
function AudienceSection() {
  const text = usePageText('partner_with_us.audience');
  const figures = useKeyFigures('partners');
  if (!text.data && figures.data.length === 0) return null;
  return (
    <Section tone="alt">
      <TextHeading text={text.data} isLoading={false} align="center" />
      {figures.data.length > 0 ? (
        <FiguresList figures={figures.data} className="mt-12 lg:mt-16" />
      ) : null}
    </Section>
  );
}

function TestimonialsSection() {
  const text = usePageText('partner_with_us.testimonials');
  const testimonials = useTestimonials();
  if (testimonials.data.length === 0) return null;
  return (
    <Section tone="alt">
      <TextHeading text={text.data} isLoading={false} align="center" />
      <TestimonialCards testimonials={testimonials.data} />
    </Section>
  );
}

/**
 * For companies: why partner, who they meet, the packages, what partners say, and the inquiry
 * form. "Choose <package>" on a card fills in the form and scrolls to it.
 */
export default function PartnerWithUs() {
  const t = useT();
  const hero = usePageText('partner_with_us.hero');
  const packagesText = usePageText('partner_with_us.packages');
  const formText = usePageText('partner_with_us.form');
  const packages = usePackages();
  const { data: settings } = useEventSettings();
  const sendCta = useCta('send_inquiry');
  const [chosenPackage, setChosenPackage] = useState('');

  const choose = (name: string) => {
    setChosenPackage(name);
    document.getElementById('inquiry')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
      <Seo page="partnerWithUs" />
      <PageHero
        text={hero.data}
        isLoading={hero.isPending}
        fallbackTitle="Partner with us"
        cta={
          <Button
            {...linkProps(sendCta.href)}
            size="lg"
            icon={<ArrowRight aria-hidden="true" className="size-4" />}
          >
            {sendCta.label}
          </Button>
        }
      />
      <ValueSection />
      <AudienceSection />
      {packages.data.length > 0 ? (
        <Section decor="bubbles">
          <TextHeading text={packagesText.data} isLoading={false} align="center" />
          <PackageCards packages={packages.data} onChoose={choose} />
        </Section>
      ) : null}
      <TestimonialsSection />
      <Section decor="ripples" id="inquiry">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16">
          <div>
            <TextHeading text={formText.data} isLoading={false} />
            {settings?.contact_email ? (
              <p className="mt-8 text-muted">
                {t('inquiry.email_us')}{' '}
                <a
                  href={`mailto:${settings.contact_email}`}
                  className="inline-flex items-center gap-1.5 font-semibold text-primary-dark underline-offset-4 hover:underline"
                >
                  <Mail aria-hidden="true" className="size-4" />
                  {settings.contact_email}
                </a>
              </p>
            ) : null}
          </div>
          <div className="min-w-0">
            <InquiryForm packages={packages.data} chosenPackage={chosenPackage} />
          </div>
        </div>
      </Section>
    </>
  );
}
