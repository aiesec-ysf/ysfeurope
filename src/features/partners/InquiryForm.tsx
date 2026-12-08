import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/Button';
import {
  CheckboxField,
  FormAlert,
  HoneypotField,
  SelectField,
  TextAreaField,
  TextField,
} from '@/components/form/Fields';
import { trackGoal } from '@/features/analytics/analytics';
import { useCta, useT } from '@/features/content/useT';
import { ConsentLabel } from '@/features/forms/ConsentLabel';
import type { SubmitProblem } from '@/features/forms/submission';
import { usePageText } from '@/features/pageTexts/usePageText';
import type { PartnershipPackage } from '@/lib/types';
import { inquirySchema, submitInquiry, type InquiryInput, type InquiryValues } from './inquiry';

interface InquiryFormProps {
  packages: PartnershipPackage[];
  /** A package chosen on its card: preselected here. */
  chosenPackage: string;
}

/**
 * The partnership inquiry form. Like the registration form, it thanks the sender at once and
 * brings the form back, still filled in, if the database refuses the inquiry.
 */
export function InquiryForm({ packages, chosenPackage }: InquiryFormProps) {
  const t = useT();
  const sendCta = useCta('send_inquiry');
  const success = usePageText('partner_with_us.success');
  const [sent, setSent] = useState(false);
  const [problem, setProblem] = useState<SubmitProblem | null>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const successRef = useRef<HTMLDivElement>(null);

  const schema = useMemo(() => inquirySchema(t), [t]);
  const form = useForm<InquiryInput, unknown, InquiryValues>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: {
      company: '',
      contact_name: '',
      email: '',
      phone: '',
      package_interest: chosenPackage,
      message: '',
      consent: false,
      website: '',
    },
  });
  const { errors, isSubmitting } = form.formState;

  // "Choose Gold" on a package card fills in the package.
  useEffect(() => {
    if (chosenPackage) form.setValue('package_interest', chosenPackage);
  }, [chosenPackage, form]);

  const problemMessage: Record<SubmitProblem, string> = {
    closed: t('form.error_generic'),
    full: t('form.error_generic'),
    age: t('form.error_generic'),
    rate_limited: t('form.error_rate_limited'),
    invalid: t('form.fix_errors'),
    network: t('form.error_network'),
    unknown: t('form.error_generic'),
  };

  // Called from the submit event, so nothing here runs during render.
  const send = async (values: InquiryValues) => {
    setProblem(null);
    setSent(true);
    requestAnimationFrame(() => successRef.current?.focus());
    const result = await submitInquiry(values);
    if (result.ok) {
      trackGoal('inquiry');
    } else {
      setSent(false);
      setProblem(result.problem);
      requestAnimationFrame(() => alertRef.current?.focus());
    }
  };
  const onSubmit = (event: FormEvent<HTMLFormElement>) => void form.handleSubmit(send)(event);

  return (
    <>
      <div
        ref={successRef}
        tabIndex={-1}
        hidden={!sent}
        role="status"
        className="glass rounded-card p-8 text-center glass-light outline-none sm:p-10"
      >
        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary text-white">
          <CheckCircle2 aria-hidden="true" className="size-7" />
        </span>
        {success.data?.title ? <h3 className="mt-5 text-h3">{success.data.title}</h3> : null}
        {success.data?.body ? (
          <p className="mx-auto mt-3 max-w-md text-muted">{success.data.body}</p>
        ) : null}
      </div>

      <form
        noValidate
        onSubmit={onSubmit}
        hidden={sent}
        className="glass relative grid gap-5 rounded-card p-6 glass-light sm:grid-cols-2 sm:p-8"
      >
        {problem ? (
          <div className="sm:col-span-2">
            <FormAlert ref={alertRef}>{problemMessage[problem]}</FormAlert>
          </div>
        ) : null}
        <TextField
          label={t('inquiry.company')}
          autoComplete="organization"
          error={errors.company?.message}
          className="sm:col-span-2"
          {...form.register('company')}
        />
        <TextField
          label={t('inquiry.contact_name')}
          autoComplete="name"
          error={errors.contact_name?.message}
          {...form.register('contact_name')}
        />
        <TextField
          label={t('inquiry.email')}
          type="email"
          inputMode="email"
          autoComplete="email"
          error={errors.email?.message}
          {...form.register('email')}
        />
        <TextField
          label={t('inquiry.phone')}
          type="tel"
          autoComplete="tel"
          optional={t('form.optional')}
          error={errors.phone?.message}
          {...form.register('phone')}
        />
        <SelectField
          label={t('inquiry.package')}
          optional={t('form.optional')}
          {...form.register('package_interest')}
        >
          <option value="">{t('inquiry.package_none')}</option>
          {packages.map((pack) => (
            <option key={pack.id} value={pack.name}>
              {pack.price_label ? `${pack.name} (${pack.price_label})` : pack.name}
            </option>
          ))}
        </SelectField>
        <TextAreaField
          label={t('inquiry.message')}
          hint={t('inquiry.message_hint')}
          rows={5}
          error={errors.message?.message}
          className="sm:col-span-2"
          {...form.register('message')}
        />
        <CheckboxField
          label={<ConsentLabel text={t('inquiry.consent')} />}
          error={errors.consent?.message}
          className="sm:col-span-2"
          {...form.register('consent')}
        />
        <HoneypotField {...form.register('website')} />
        <div className="sm:col-span-2">
          <Button
            type="submit"
            size="lg"
            disabled={isSubmitting}
            className="w-full sm:w-auto"
            icon={<ArrowRight aria-hidden="true" className="size-4" />}
          >
            {isSubmitting ? t('form.sending') : sendCta.label}
          </Button>
        </div>
      </form>
    </>
  );
}
