import type * as Real from '@/config/transport-policy';

export const BUILD_VARIANT_MARKER = '__BUILD_VARIANT_SHARED__';

/** A variant build may reach a local API over plain http. */
export const allowsHttp: typeof Real.allowsHttp = true;
