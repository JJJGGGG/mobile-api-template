import { errorResponseSchema } from '@myapp/contracts';
import type { z } from 'zod';
import { ApiContractError, ApiNetworkError, ApiResponseError } from './errors';

export interface GetOptions {
  /** Non-2xx statuses whose body has the success shape, such as a 503 that says what is down. */
  successStatuses?: readonly number[];
}

export interface ApiClient {
  /** GET `path` and return the body parsed with `schema`; the raw JSON is never returned. */
  get<T>(path: string, schema: z.ZodType<T>, options?: GetOptions): Promise<T>;
}

export interface ApiClientOptions {
  baseUrl: string;
  fetchFn?: typeof fetch;
  timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 10_000;

// A path stays under the base URL: it starts with a single slash and has no `@`, `\\` or `..`, nor an
// encoded dot, which a URL parser would read as part of `..`.
const SAFE_PATH = /^\/(?!\/)[\w\-.~%/]*(\?[\w\-.~%=&]*)?$/;

function assertSafePath(path: string): void {
  const encodedDot = /%2e/i.test(path.split('?')[0] ?? '');
  if (!SAFE_PATH.test(path) || encodedDot || path.split(/[/?]/).includes('..')) throw new Error('Invalid API path');
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return undefined;
  }
}

function toResponseError(status: number, body: unknown): ApiResponseError {
  const parsed = errorResponseSchema.safeParse(body);
  return new ApiResponseError(status, parsed.success ? parsed.data : undefined);
}

interface Answer<T> {
  path: string;
  response: Response;
  body: unknown;
  schema: z.ZodType<T>;
  successStatuses: readonly number[];
}

/** The parsed body of a successful answer; any other answer throws. */
function parseAnswer<T>({ path, response, body, schema, successStatuses }: Answer<T>): T {
  const expected = response.ok || successStatuses.includes(response.status);
  const parsed = expected ? schema.safeParse(body) : undefined;
  if (parsed?.success) return parsed.data;
  // An extra status with another shape, such as a proxy's 503 page, is still a failed response.
  if (!response.ok) throw toResponseError(response.status, body);
  throw new ApiContractError(path.split('?')[0] ?? '');
}

export function createApiClient({
  baseUrl,
  fetchFn = fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
}: ApiClientOptions): ApiClient {
  const base = baseUrl.replace(/\/+$/, '');
  async function get<T>(path: string, schema: z.ZodType<T>, { successStatuses = [] }: GetOptions = {}): Promise<T> {
    assertSafePath(path);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetchFn(`${base}${path}`, {
        method: 'GET',
        redirect: 'error', // a redirect could send later auth headers to another origin
        headers: { accept: 'application/json' },
        signal: controller.signal,
      }).catch(() => {
        throw new ApiNetworkError();
      });
      const body = await readJson(response);
      if (controller.signal.aborted) throw new ApiNetworkError(); // the timeout hit while reading the body
      return parseAnswer({ path, response, body, schema, successStatuses });
    } finally {
      clearTimeout(timer);
    }
  }
  return { get };
}
