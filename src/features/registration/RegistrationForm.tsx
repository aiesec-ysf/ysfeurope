import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, CheckCircle2, Lock } from 'lucide-react';
import { useMemo, useRef, useState, type FormEvent } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Button } from '@/components/Button';
import {
  CheckboxField,
  ChoiceGroup,
  FormAlert,
  HoneypotField,
  SelectField,
  TextAreaField,
  TextField,
} from '@/components/form/Fields';
import { trackGoal } from '@/features/analytics/analytics';
import { useT } from '@/features/content/useT';
import { ConsentLabel } from '@/features/forms/ConsentLabel';
import type { SubmitProblem } from '@/features/forms/submission';
import { usePageText } from '@/features/pageTexts/usePageText';
import { useEventSettings, useRegistrationState } from '@/features/settings/useEventSettings';
import { formatDateRange, isoDayInZone } from '@/lib/format';
import { countryList } from './countries';
import {
  OCCUPATIONS,
  PARTICIPATIONS,
  registrationSchema,
  submitRegistration,
  type RegistrationInput,
  type RegistrationValues,
} from './registration';

const legendClass = 'text-xl font-semibold text-ink';
const today = () => new Date().toISOString().slice(0, 10);

/**
 * The registration form. It follows the live registration state: open, full with a waitlist
 * (the button becomes "Join the waitlist"), or closed (the closed message replaces it). After
 * sending, the thank-you message shows at once (optimistic); if the database refuses, the form
 * comes back with everything still filled in and the reason on top.
 */
export function RegistrationForm() {
  const t = useT();
  const { data: settings } = useEventSettings();
  const { data: registration } = useRegistrationState();
  const success = usePageText('register.success');
  const [sent, setSent] = useState<'registered' | 'waitlist' | null>(null);
  const [problem, setProblem] = useState<SubmitProblem | null>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const successRef = useRef<HTMLDivElement>(null);

  const timezone = settings?.timezone ?? 'Europe/Brussels';
  const firstDay = settings?.starts_at ? isoDayInZone(settings.starts_at, timezone) : null;
  const ageText = {
    min: settings?.min_age ?? 18,
    max: settings?.max_age ?? 30,
    date: settings?.starts_at ? formatDateRange(settings.starts_at, null, timezone) : '',
  };
  const ageMessage = t('register.error_age', ageText);

  const schema = useMemo(
    () =>
      registrationSchema(t, {
        firstDay,
        minAge: ageText.min,
        maxAge: ageText.max,
        message: ageMessage,
      }),
    [t, firstDay, ageText.min, ageText.max, ageMessage],
  );

  const form = useForm<RegistrationInput, unknown, RegistrationValues>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: {
      full_name: '',
      email: '',
      date_of_birth: '',
      country: '',
      city: '',
      organisation: '',
      team_name: '',
      dietary_needs: '',
      accessibility_needs: '',
      heard_from: '',
      consent: false,
      website: '',
    },
  });
  const { errors, isSubmitting } = form.formState;
  const participation = useWatch({ control: form.control, name: 'participation' });

  const waitlist = Boolean(registration?.full && registration.waitlist);
  const closed = !registration?.open || Boolean(registration.full && !registration.waitlist);
  const closedMessage = settings?.registration_closed_message || t('register.closed_title');

  const problemMessage: Record<SubmitProblem, string> = {
    closed: closedMessage,
    full: closedMessage,
    age: ageMessage,
    rate_limited: t('form.error_rate_limited'),
    invalid: t('form.fix_errors'),
    network: t('form.error_network'),
    unknown: t('form.error_generic'),
  };

  // Called from the submit event, so nothing here runs during render.
  const send = async (values: RegistrationValues) => {
    setProblem(null);
    // Optimistic: thank the person at once, while the database confirms.
    setSent(waitlist ? 'waitlist' : 'registered');
    requestAnimationFrame(() => successRef.current?.focus());
    const result = await submitRegistration(values);
    if (result.ok) {
      trackGoal('registration');
    } else {
      setSent(null);
      setProblem(result.problem);
      if (result.problem === 'age') form.setError('date_of_birth', { message: ageMessage });
      requestAnimationFrame(() => alertRef.current?.focus());
    }
  };
  const onSubmit = (event: FormEvent<HTMLFormElement>) => void form.handleSubmit(send)(event);

  const heardFrom = t('register.heard_from.options')
    .split('|')
    .map((option) => option.trim())
    .filter(Boolean);
  const message = (field: keyof RegistrationInput) => errors[field]?.message;

  if (closed && !sent) {
    return (
      <div className="glass rounded-card p-8 text-center glass-light sm:p-10">
        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary-tint text-primary-dark">
          <Lock aria-hidden="true" className="size-6" />
        </span>
        <h2 className="mt-5 text-h3">{t('register.closed_title')}</h2>
        {settings?.registration_closed_message ? (
          <p className="mx-auto mt-3 max-w-md text-muted">{settings.registration_closed_message}</p>
        ) : null}
      </div>
    );
  }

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
        <h2 className="mt-5 text-h3">
          {sent === 'waitlist'
            ? t('register.waitlist_title')
            : success.data?.title || t('register.done')}
        </h2>
        <p className="mx-auto mt-3 max-w-md text-muted">
          {sent === 'waitlist' ? t('register.waitlist_body') : success.data?.body}
        </p>
        <Button
          to="/agenda"
          variant="ghost"
          className="mt-6"
          icon={<ArrowRight aria-hidden="true" className="size-4" />}
        >
          {t('register.explore_agenda')}
        </Button>
      </div>

      {/* Stays mounted while the thank-you shows, so a refused registration keeps its answers. */}
      <form
        noValidate
        onSubmit={onSubmit}
        hidden={Boolean(sent)}
        className="glass relative space-y-10 rounded-card p-6 glass-light sm:p-8"
      >
        {problem ? <FormAlert ref={alertRef}>{problemMessage[problem]}</FormAlert> : null}
        {waitlist ? (
          <p className="rounded-btn bg-primary-tint/70 px-4 py-3 text-sm font-medium text-primary-dark">
            {t('register.waitlist_note')}
          </p>
        ) : null}

        <fieldset>
          <legend className={legendClass}>{t('register.section_you')}</legend>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <TextField
              label={t('register.full_name')}
              autoComplete="name"
              error={message('full_name')}
              className="sm:col-span-2"
              {...form.register('full_name')}
            />
            <TextField
              label={t('register.email')}
              type="email"
              inputMode="email"
              autoComplete="email"
              hint={t('register.email_hint')}
              error={message('email')}
              className="sm:col-span-2"
              {...form.register('email')}
            />
            <TextField
              label={t('register.date_of_birth')}
              type="date"
              autoComplete="bday"
              max={today()}
              hint={ageText.date ? t('register.age_hint', ageText) : undefined}
              error={message('date_of_birth')}
              className="sm:col-span-2"
              {...form.register('date_of_birth')}
            />
            <SelectField
              label={t('register.country')}
              autoComplete="country"
              error={message('country')}
              {...form.register('country')}
            >
              <option value="">{t('register.country_placeholder')}</option>
              {countryList().map((country) => (
                <option key={country.code} value={country.code}>
                  {country.name}
                </option>
              ))}
            </SelectField>
            <TextField
              label={t('register.city')}
              autoComplete="address-level2"
              error={message('city')}
              {...form.register('city')}
            />
          </div>
        </fieldset>

        <fieldset>
          <legend className={legendClass}>{t('register.section_work')}</legend>
          <div className="mt-5 grid gap-5">
            <TextField
              label={t('register.organisation')}
              autoComplete="organization"
              error={message('organisation')}
              {...form.register('organisation')}
            />
            <ChoiceGroup
              legend={t('register.occupation')}
              columns={2}
              error={message('occupation')}
              options={OCCUPATIONS.map((value) => ({
                value,
                label: t(`register.occupation.${value}`),
              }))}
              inputProps={form.register('occupation')}
            />
          </div>
        </fieldset>

        <fieldset>
          <legend className={legendClass}>{t('register.section_hackathon')}</legend>
          <div className="mt-5 grid gap-5">
            <ChoiceGroup
              legend={t('register.participation')}
              error={message('participation')}
              options={PARTICIPATIONS.map((value) => ({
                value,
                label: t(`register.participation.${value}`),
                hint: t(`register.participation.${value}_hint`),
              }))}
              inputProps={form.register('participation')}
            />
            {participation && participation !== 'alone' ? (
              <TextField
                label={t('register.team_name')}
                hint={t('register.team_name_hint')}
                error={message('team_name')}
                {...form.register('team_name')}
              />
            ) : null}
          </div>
        </fieldset>

        <fieldset>
          <legend className={legendClass}>{t('register.section_practical')}</legend>
          <div className="mt-5 grid gap-5">
            <TextField
              label={t('register.dietary')}
              optional={t('form.optional')}
              hint={t('register.dietary_hint')}
              error={message('dietary_needs')}
              {...form.register('dietary_needs')}
            />
            <TextAreaField
              label={t('register.accessibility')}
              optional={t('form.optional')}
              hint={t('register.accessibility_hint')}
              error={message('accessibility_needs')}
              {...form.register('accessibility_needs')}
            />
            <SelectField
              label={t('register.heard_from')}
              optional={t('form.optional')}
              {...form.register('heard_from')}
            >
              <option value="" />
              {heardFrom.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </SelectField>
          </div>
        </fieldset>

        <CheckboxField
          label={<ConsentLabel text={t('register.consent')} />}
          error={message('consent')}
          {...form.register('consent')}
        />
        <HoneypotField {...form.register('website')} />

        <Button
          type="submit"
          size="lg"
          disabled={isSubmitting}
          className="w-full sm:w-auto"
          icon={<ArrowRight aria-hidden="true" className="size-4" />}
        >
          {isSubmitting
            ? t('form.sending')
            : waitlist
              ? t('register.submit_waitlist')
              : t('register.submit')}
        </Button>
      </form>
    </>
  );
}
