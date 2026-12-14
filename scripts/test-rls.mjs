#!/usr/bin/env node
/**
 * Row Level Security smoke test: acts as an anonymous visitor (anon key only) and checks
 * that everything a visitor must NOT be able to do actually fails.
 *
 *   npm run test:rls            # read/write attempts that must fail (changes nothing)
 *   npm run test:rls -- --write # also checks that a valid registration IS accepted
 *                               # (creates one row with an @example.org address)
 *
 * Exit code 1 if any check fails, so it can run in CI.
 */
import { existsSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

if (existsSync('.env.local')) process.loadEnvFile('.env.local');
const url = process.env.VITE_SUPABASE_URL;
const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
if (!url || !anonKey) {
  console.error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY.');
  process.exit(1);
}

const anon = createClient(url, anonKey, { auth: { persistSession: false } });
const write = process.argv.includes('--write');
let failures = 0;

function report(ok, label, detail = '') {
  if (!ok) failures++;
  console.log(`${ok ? '  ✓' : '  ✗'} ${label}${detail ? ` (${detail})` : ''}`);
}

/** A read is safe if it errors or returns no rows. */
async function cannotRead(table, client = anon) {
  const { data, error } = await client.from(table).select('*').limit(1);
  report(
    Boolean(error) || (data ?? []).length === 0,
    `anon cannot read ${table}`,
    error?.code ?? `${data?.length ?? 0} rows`,
  );
}

async function mustFail(label, run) {
  const { data, error, count } = await run();
  const changed = Array.isArray(data) ? data.length : (count ?? 0);
  report(Boolean(error) || changed === 0, label, error?.code ?? `${changed} rows affected`);
}

/** A registration that passes every check; tests change one field to break it. */
const person = (overrides = {}) => ({
  full_name: 'Test Person',
  email: 'rls-test@example.org',
  organisation: 'Test University',
  city: 'Brussels',
  country: 'BE',
  occupation: 'student',
  date_of_birth: '2002-05-01',
  participation: 'alone',
  consent: true,
  ...overrides,
});

console.log('Submissions and admin data are write-only or private');
for (const table of [
  'registrations',
  'hackathon_applications',
  'partner_inquiries',
  'profiles',
  'admin_invites',
  'content_history',
]) {
  await cannotRead(table);
}

console.log('Analytics is not reachable through the API');
const analytics = anon.schema('analytics');
for (const table of [
  'page_views',
  'goals',
  'daily_stats',
  'hourly_stats',
  'consent_log',
  'salts',
  'rollup_state',
]) {
  const { error } = await analytics.from(table).select('*').limit(1);
  report(Boolean(error), `anon cannot read analytics.${table}`, error?.code);
}
// Only the tracking Edge Functions (service role) may record events and read the day's salt.
await mustFail('anon cannot read the daily salt', () => anon.rpc('track_salt'));
await mustFail('anon cannot record a page view directly', () =>
  anon.rpc('track_event', {
    payload: { kind: 'view', visitor_hash: 'a'.repeat(64), path: '/rls-test' },
  }),
);
await mustFail('anon cannot record a consent decision directly', () =>
  anon.rpc('track_consent', { payload: { action: 'accept_all' } }),
);
// The dashboard's numbers are for the organising team only.
await mustFail('anon cannot read the analytics dashboard', () =>
  anon.rpc('admin_analytics', { from_day: '2026-01-01', to_day: '2026-01-31' }),
);
await mustFail('anon cannot read a page trend', () =>
  anon.rpc('admin_analytics_page', {
    page_path: '/',
    from_day: '2026-01-01',
    to_day: '2026-01-31',
  }),
);
await mustFail('anon cannot see who is online', () => anon.rpc('admin_analytics_live'));
await mustFail('anon cannot read the headline numbers', () => anon.rpc('admin_analytics_headline'));
await mustFail('anon cannot read the registration statistics', () =>
  anon.rpc('admin_registration_stats'),
);
await mustFail('anon cannot list the organising team', () => anon.rpc('admin_team'));

console.log('Content cannot be changed anonymously');
await mustFail('anon cannot insert a speaker', () =>
  anon.from('speakers').insert({ slug: 'rls-test', name: 'RLS test' }).select(),
);
await mustFail('anon cannot insert a track', () =>
  anon.from('tracks').insert({ name: 'RLS test' }).select(),
);
await mustFail('anon cannot change interface copy', () =>
  anon.from('site_strings').update({ value: 'hacked' }).neq('key', '').select(),
);
await mustFail('anon cannot add a menu link', () =>
  anon.from('nav_links').insert({ menu: 'main', label: 'Hacked', href: '/' }).select(),
);
await mustFail('anon cannot change the cookie list', () =>
  anon.from('cookie_items').delete().neq('name', '').select(),
);
await mustFail('anon cannot bump the content version', () =>
  anon.from('content_version').update({ version: 0 }).eq('id', 1).select(),
);
await mustFail('anon cannot update event settings', () =>
  anon.from('event_settings').update({ event_name: 'hacked' }).eq('id', 1).select(),
);
await mustFail('anon cannot delete partners', () =>
  anon.from('partners').delete().neq('name', '').select(),
);
await mustFail('anon cannot reorder content', () =>
  anon.rpc('reorder_items', { target_table: 'speakers', ordered_ids: [] }),
);
await mustFail('anon cannot invite an admin', () =>
  anon.from('admin_invites').insert({ email: 'intruder@example.org', role: 'admin' }).select(),
);

console.log('Admin functions are closed to visitors');
await mustFail('anon cannot revert a change', () =>
  anon.rpc('revert_content_change', { change_id: 1 }),
);
await mustFail('anon cannot look up personal data', () =>
  anon.rpc('admin_person_data', { person_email: 'rls-test@example.org' }),
);
await mustFail('anon cannot delete personal data', () =>
  anon.rpc('admin_delete_person', { person_email: 'rls-test@example.org' }),
);
await mustFail('anon cannot call the RLS event trigger function', () =>
  anon.rpc('rls_auto_enable'),
);

console.log('Submissions cannot be changed anonymously');
await mustFail('anon cannot change a registration status', () =>
  anon.from('registrations').update({ status: 'accepted' }).neq('email', '').select(),
);
await mustFail('anon cannot change an inquiry status', () =>
  anon.from('partner_inquiries').update({ status: 'confirmed' }).neq('email', '').select(),
);
await mustFail('the old hackathon form is closed', () =>
  anon.from('hackathon_applications').insert({
    full_name: 'Test Person',
    email: 'rls-test@example.org',
    organisation: 'Test',
    city: 'Test',
    consent: true,
  }),
);

console.log('Drafts stay hidden');
for (const table of ['speakers', 'partners', 'sessions', 'tracks', 'page_texts', 'nav_links']) {
  const { data, error } = await anon.from(table).select('id').eq('is_published', false).limit(1);
  report(!error && (data ?? []).length === 0, `anon sees no unpublished ${table}`, error?.code);
}
{
  const { data, error } = await anon.rpc('site_content');
  const { count } = await anon
    .from('speakers')
    .select('id', { count: 'exact', head: true })
    .eq('is_published', true);
  report(
    !error && data?.version > 0 && data.speakers.length === count,
    'site_content returns everything in one request, published only',
    error?.code ?? `${data?.speakers?.length} speakers`,
  );
}

console.log('Storage');
const tiny = new Uint8Array([0x52, 0x49, 0x46, 0x46]);
for (const bucket of ['speakers', 'partners', 'gallery', 'site']) {
  const { error } = await anon.storage
    .from(bucket)
    .upload(`rls-test/${Date.now()}.webp`, tiny, { contentType: 'image/webp' });
  report(Boolean(error), `anon cannot upload to ${bucket}`, error?.message?.slice(0, 60));
}
{
  const { data, error } = await anon.storage.from('partners').list('', { limit: 5 });
  report(
    Boolean(error) || (data ?? []).length === 0,
    'anon cannot list bucket contents',
    error?.message ?? `${data?.length ?? 0} items`,
  );
}

console.log('Form validation in the database');
await mustFail('registration without consent is rejected', () =>
  anon.from('registrations').insert(person({ consent: false })),
);
await mustFail('registration with a malformed email is rejected', () =>
  anon.from('registrations').insert(person({ email: 'not-an-email' })),
);
await mustFail('registration without a country is rejected', () =>
  anon.from('registrations').insert(person({ country: 'Belgium' })),
);
await mustFail('registration older than the age limit is rejected', () =>
  anon.from('registrations').insert(person({ date_of_birth: '1980-01-01' })),
);
await mustFail('a group registration without a team name is rejected', () =>
  anon.from('registrations').insert(person({ participation: 'group', team_name: '' })),
);
await mustFail('anon cannot set created_at', () =>
  anon.from('registrations').insert(person({ created_at: '2000-01-01' })),
);
await mustFail('anon cannot set a status', () =>
  anon.from('registrations').insert(person({ status: 'accepted' })),
);
await mustFail('partner inquiry without consent is rejected', () =>
  anon.from('partner_inquiries').insert({
    company: 'Test Company',
    contact_name: 'Test Person',
    email: 'rls-test@example.org',
    message: 'Test message',
    consent: false,
  }),
);

if (write) {
  console.log('Valid submissions are accepted (--write)');
  const email = `rls-test-${Date.now()}@example.org`;
  const row = person({ email });
  const first = await anon.from('registrations').insert(row);
  report(!first.error, 'a valid registration is accepted', first.error?.message);
  const again = await anon.from('registrations').insert(row);
  report(
    !again.error,
    'registering twice is accepted silently (no duplicate row)',
    again.error?.message,
  );
  const bot = await anon
    .from('registrations')
    .insert({ ...row, email: `bot-${email}`, honeypot: 'https://spam.example' });
  report(
    !bot.error,
    'a filled-in honeypot is accepted silently (and discarded)',
    bot.error?.message,
  );
  console.log(`  ℹ Delete the test row for ${email} in the admin panel when done.`);
}

console.log(failures === 0 ? '\nAll RLS checks passed.' : `\n${failures} RLS check(s) FAILED.`);
process.exit(failures === 0 ? 0 : 1);
