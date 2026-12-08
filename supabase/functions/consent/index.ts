/**
 * Cookie-banner decisions: a random id the browser keeps with its choice, the action (accept
 * all, reject all, custom, withdraw), the categories allowed and the policy version. No IP
 * address or other personal data is stored; the address is only hashed in memory to limit how
 * many decisions one network can send. Deployed without JWT verification, like `track`.
 */
import { clientAddress, dailyHash, isUuid, rpc, serveBeacon } from '../_shared/collect.ts';

const ACTIONS = new Set(['accept_all', 'reject_all', 'custom', 'withdraw']);

// c (consent id), a (action), an (analytics allowed), em (external media allowed), pv (policy
// version).
serveBeacon((body, request) => {
  const version = body.pv;
  if (!isUuid(body.c) || typeof body.a !== 'string' || !ACTIONS.has(body.a)) return;
  if (typeof body.an !== 'boolean' || typeof body.em !== 'boolean') return;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) return;
  if (version > 1_000_000) return;
  const address = clientAddress(request);
  if (!address) return;

  return (async () => {
    const client_hash = await dailyHash('consent', address);
    await rpc('track_consent', {
      payload: {
        consent_id: body.c,
        action: body.a,
        analytics: body.an,
        external_media: body.em,
        policy_version: version,
        client_hash,
      },
    });
  })();
});
