import { isDevBuild } from './build';

/**
 * Whether the API URL may use plain http. A release build accepts https only. Build variants
 * (step 8) replace this file to allow local http.
 */
export const allowsHttp: boolean = isDevBuild;
