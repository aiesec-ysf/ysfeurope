import { z } from '@/lib/zod';
import type { Translate } from '@/features/content/useT';
import { classifySubmitError, type SubmitResult } from '@/features/forms/submission';
import { supabase } from '@/lib/supabase';

export const OCCUPATIONS = ['student', 'young_professional', 'job_seeker', 'other'] as const;
export const PARTICIPATIONS = ['alone', 'group', 'team'] as const;

/** Same pattern as the database check. */
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** Age in whole years on `day` for someone born on `birth` (both YYYY-MM-DD). */
export function ageOn(day: string, birth: string): number {
  const [dayYear = 0, dayMonth = 0, dayOfMonth = 0] = day.split('-').map(Number);
  const [birthYear = 0, birthMonth = 0, birthDay = 0] = birth.split('-').map(Number);
  const hadBirthday = dayMonth > birthMonth || (dayMonth === birthMonth && dayOfMonth >= birthDay);
  return dayYear - birthYear - (hadBirthday ? 0 : 1);
}

export interface AgeRule {
  /** First day of the event (YYYY-MM-DD) in its time zone; null = no check. */
  firstDay: string | null;
  minAge: number;
  maxAge: number;
  message: string;
}

/**
 * The registration form's rules: the same as the database's (lengths, email, country code,
 * age on the first day, team name for groups and teams), checked in the browser first so
 * people see problems next to the field.
 */
export function registrationSchema(t: Translate, age: AgeRule) {
  const text = (min: number, max: number) =>
    z
      .string()
      .trim()
      .min(1, t('form.required'))
      .min(min, t('form.too_short', { min }))
      .max(max, t('form.too_long', { max }));
  const optional = (max: number) => z.string().trim().max(max, t('form.too_long', { max }));

  return z
    .object({
      full_name: text(2, 120),
      email: z
        .string()
        .trim()
        .min(1, t('form.required'))
        .max(254, t('form.too_long', { max: 254 }))
        .regex(EMAIL, t('form.email_invalid')),
      date_of_birth: z
        .string()
        .min(1, t('form.required'))
        .refine((birth) => {
          if (!age.firstDay) return true;
          const years = ageOn(age.firstDay, birth);
          return years >= age.minAge && years <= age.maxAge;
        }, age.message),
      country: z.string().regex(/^[A-Z]{2}$/, t('form.choose')),
      city: text(1, 120),
      organisation: text(2, 160),
      occupation: z.enum(OCCUPATIONS, { error: t('form.choose') }),
      participation: z.enum(PARTICIPATIONS, { error: t('form.choose') }),
      team_name: optional(80),
      dietary_needs: optional(300),
      accessibility_needs: optional(300),
      heard_from: z.string().max(80),
      consent: z.boolean().refine(Boolean, t('form.consent_required')),
      /** Honeypot: people never see it. */
      website: z.string(),
    })
    .superRefine((values, context) => {
      if (values.participation !== 'alone' && values.team_name.length < 2) {
        context.addIssue({
          code: 'custom',
          path: ['team_name'],
          message: t('register.error_team'),
        });
      }
    });
}

type Schema = ReturnType<typeof registrationSchema>;
export type RegistrationInput = z.input<Schema>;
export type RegistrationValues = z.output<Schema>;

/**
 * Sends a registration. Anonymous visitors can only insert, never read back, so success is
 * the absence of an error. The database sets the status (pending, or waitlisted when full),
 * the consent time and policy version, and drops bot submissions silently.
 */
export async function submitRegistration(values: RegistrationValues): Promise<SubmitResult> {
  const { error } = await supabase.from('registrations').insert({
    full_name: values.full_name,
    email: values.email.toLowerCase(),
    date_of_birth: values.date_of_birth,
    country: values.country,
    city: values.city,
    organisation: values.organisation,
    occupation: values.occupation,
    participation: values.participation,
    team_name: values.participation === 'alone' ? '' : values.team_name,
    dietary_needs: values.dietary_needs,
    accessibility_needs: values.accessibility_needs,
    heard_from: values.heard_from,
    consent: true,
    honeypot: values.website || null,
  });
  return error ? { ok: false, problem: classifySubmitError(error) } : { ok: true };
}
