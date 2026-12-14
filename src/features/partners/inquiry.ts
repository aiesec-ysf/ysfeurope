import { z } from '@/lib/zod';
import type { Translate } from '@/features/content/useT';
import { classifySubmitError, type SubmitResult } from '@/features/forms/submission';
import { supabase } from '@/lib/supabase';

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** The partnership inquiry's rules, the same as the database's. */
export function inquirySchema(t: Translate) {
  const text = (min: number, max: number) =>
    z
      .string()
      .trim()
      .min(1, t('form.required'))
      .min(min, t('form.too_short', { min }))
      .max(max, t('form.too_long', { max }));
  return z.object({
    company: text(2, 160),
    contact_name: text(2, 120),
    email: z
      .string()
      .trim()
      .min(1, t('form.required'))
      .max(254, t('form.too_long', { max: 254 }))
      .regex(EMAIL, t('form.email_invalid')),
    phone: z
      .string()
      .trim()
      .max(40, t('form.too_long', { max: 40 })),
    package_interest: z.string().max(120),
    message: text(2, 3000),
    consent: z.boolean().refine(Boolean, t('form.consent_required')),
    /** Honeypot: people never see it. */
    website: z.string(),
  });
}

type Schema = ReturnType<typeof inquirySchema>;
export type InquiryInput = z.input<Schema>;
export type InquiryValues = z.output<Schema>;

/** Sends an inquiry; the database sets its status, consent time and policy version. */
export async function submitInquiry(values: InquiryValues): Promise<SubmitResult> {
  const { error } = await supabase.from('partner_inquiries').insert({
    company: values.company,
    contact_name: values.contact_name,
    email: values.email.toLowerCase(),
    phone: values.phone,
    package_interest: values.package_interest,
    message: values.message,
    consent: true,
    honeypot: values.website || null,
  });
  return error ? { ok: false, problem: classifySubmitError(error) } : { ok: true };
}
