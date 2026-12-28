import type * as Real from '@/config/env';

export const BUILD_VARIANT_MARKER = '__BUILD_VARIANT_SHARED__';

// For the variants that call no API (demo and e2e): no .env is needed. The `.invalid` domain never
// resolves, so a request that slipped through would reach nobody.
const noApi: Real.EnvResult = { ok: true, env: { apiUrl: 'https://api.invalid' } };

export const parseEnv: typeof Real.parseEnv = () => noApi;
export const loadEnv: typeof Real.loadEnv = () => noApi;
