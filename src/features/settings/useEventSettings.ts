import { queryOptions, useQuery } from '@tanstack/react-query';
import { fetchOne } from '@/lib/query';
import { assertSupabaseConfigured, supabase } from '@/lib/supabase';
import type { EventSettings } from '@/lib/types';

const COLUMNS =
  'event_name, hero_eyebrow, hero_text, hero_image, starts_at, ends_at, timezone, city, venue_name, venue_address, venue_map_url, registration_open, registration_note, registration_closed_message, hackathon_open, hackathon_closed_message, organisers, contact_email, instagram_url, linkedin_url, facebook_url, privacy_policy_url';

export const eventSettingsQuery = queryOptions({
  queryKey: ['public', 'event-settings'],
  queryFn: () => {
    assertSupabaseConfigured();
    return fetchOne<EventSettings>(
      supabase.from('event_settings').select(COLUMNS).eq('id', 1).single(),
    );
  },
});

export function useEventSettings() {
  return useQuery(eventSettingsQuery);
}
