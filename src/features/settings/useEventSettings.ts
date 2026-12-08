import { useContent } from '@/features/content/useContent';
import type { SiteContent } from '@/lib/types';

const selectSettings = (content: SiteContent) => content.settings;
const selectRegistration = (content: SiteContent) => content.registration;

export function useEventSettings() {
  return useContent(selectSettings);
}

/** Whether the registration form is open, full, and offers a waitlist; updates live. */
export function useRegistrationState() {
  return useContent(selectRegistration);
}
