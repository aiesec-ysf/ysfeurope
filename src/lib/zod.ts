import { z } from 'zod';

// The site's Content Security Policy forbids eval. Zod would test whether it may compile its
// checks with it (and fall back when it may not), but the test itself is reported as a policy
// violation, so it is told up front not to try.
z.config({ jitless: true });

export { z };
