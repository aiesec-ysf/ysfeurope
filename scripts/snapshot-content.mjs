#!/usr/bin/env node
/**
 * Saves the published content (Supabase function `site_content()`) to
 * src/content/snapshot.json. The build bundles it, so a first visit shows real content at once,
 * before Supabase answers, and even if it never does. Open pages then fetch the latest content
 * in the background and follow changes live.
 *
 * Runs before every build (npm "prebuild"). Without Supabase settings or network access it
 * keeps the existing file, so a build never fails because of it.
 *
 *   npm run snapshot:content
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

if (existsSync('.env.local')) process.loadEnvFile('.env.local');
const url = process.env.VITE_SUPABASE_URL?.replace(/\/+$/, '');
const key = process.env.VITE_SUPABASE_ANON_KEY;
const target = new URL('../src/content/snapshot.json', import.meta.url);

function keep(reason) {
  const exists = existsSync(target);
  console.warn(
    `snapshot: ${reason}; ${exists ? 'keeping the existing snapshot' : 'no snapshot yet'}.`,
  );
  if (!exists) process.exitCode = 1;
}

if (!url || !key) {
  keep('no Supabase URL or anon key');
} else {
  try {
    const response = await fetch(`${url}/rest/v1/rpc/site_content`, {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: '{}',
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const content = await response.json();
    if (typeof content?.version !== 'number' || !Array.isArray(content.speakers)) {
      throw new Error('unexpected response');
    }
    const json = `${JSON.stringify(content, null, 2)}\n`;
    const previous = existsSync(target) ? readFileSync(target, 'utf8') : '';
    if (json === previous) {
      console.log(`snapshot: content unchanged (version ${content.version}).`);
    } else {
      writeFileSync(target, json);
      console.log(`snapshot: saved content version ${content.version} (${json.length} bytes).`);
    }
  } catch (error) {
    keep(`could not fetch the content (${error.message})`);
  }
}
