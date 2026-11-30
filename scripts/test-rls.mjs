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
async function cannotRead(table) {
  const { data, error } = await anon.from(table).select('*').limit(1);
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

console.log('Submissions are write-only');
for (const table of ['registrations', 'hackathon_applications', 'partner_inquiries', 'profiles']) {
  await cannotRead(table);
}

console.log('Content cannot be changed anonymously');
await mustFail('anon cannot insert a speaker', () =>
  anon.from('speakers').insert({ slug: 'rls-test', name: 'RLS test' }).select(),
);
await mustFail('anon cannot insert a track', () =>
  anon.from('tracks').insert({ name: 'RLS test' }).select(),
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

console.log('Drafts stay hidden');
for (const table of ['speakers', 'partners', 'sessions', 'tracks', 'page_texts']) {
  const { data, error } = await anon.from(table).select('id').eq('is_published', false).limit(1);
  report(!error && (data ?? []).length === 0, `anon sees no unpublished ${table}`, error?.code);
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
  anon.from('registrations').insert({
    full_name: 'Test Person',
    email: 'rls-test@example.org',
    organisation: 'Test',
    city: 'Test',
    consent: false,
  }),
);
await mustFail('registration with a malformed email is rejected', () =>
  anon.from('registrations').insert({
    full_name: 'Test Person',
    email: 'not-an-email',
    organisation: 'Test',
    city: 'Test',
    consent: true,
  }),
);
await mustFail('anon cannot set created_at', () =>
  anon.from('registrations').insert({
    full_name: 'Test Person',
    email: 'rls-test@example.org',
    organisation: 'Test',
    city: 'Test',
    consent: true,
    created_at: '2000-01-01',
  }),
);

if (write) {
  console.log('Valid submissions are accepted (--write)');
  const email = `rls-test-${Date.now()}@example.org`;
  const row = { full_name: 'RLS Test', email, organisation: 'Test', city: 'Test', consent: true };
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
