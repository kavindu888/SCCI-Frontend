// SEC-R1: zod probes for eval support with Function(''), which a Content-Security-Policy without 'unsafe-eval' reports as a
// violation. Jitless mode skips the probe (and the generated-code fast path), so the policy can stay strict.
// This module must be imported BEFORE any module that builds a zod schema (see main.jsx).
import { z } from 'zod';

z.config({ jitless: true });
