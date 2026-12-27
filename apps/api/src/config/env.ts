import { z } from 'zod';

export const APP_CONFIG = Symbol('APP_CONFIG');

export interface DbConfig {
  host: string;
  port: number;
  name: string;
  user: string;
  password: string;
  ssl: boolean;
}

export interface AppConfig {
  nodeEnv: 'development' | 'test' | 'production';
  port: number;
  logLevel: 'debug' | 'info' | 'warn' | 'error';
  db: DbConfig;
  corsOrigins: string[];
  trustProxyHops: number;
  throttle: { limit: number; ttlMs: number };
}

const port = z.coerce.number().int().min(1).max(65535);
const required = z.string().min(1);
const positive = z.coerce.number().int().min(1);

// Wildcards are not origins, so CORS can only be opened to listed origins.
const isHttpOrigin = (value: string) =>
  !value.includes('*') &&
  URL.canParse(value) && /^https?:$/.test(new URL(value).protocol) && new URL(value).origin === value;
const corsOrigin = z.string().refine(isHttpOrigin, { message: 'must be an http(s) origin without a path or trailing slash' });
// Comma-separated. Empty means CORS stays closed.
const corsOrigins = z
  .string()
  .default('')
  .transform((value) => value.split(',').map((origin) => origin.trim()).filter(Boolean))
  .pipe(z.array(corsOrigin));

const dbSchema = z.object({
  DB_HOST: required,
  DB_PORT: port.default(5432),
  DB_NAME: required,
  DB_USER: required,
  DB_PASSWORD: required,
  // No default, so an unencrypted connection is always a choice someone made.
  DB_SSL: z.enum(['true', 'false']),
});

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']),
  PORT: port.default(3000),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  ...dbSchema.shape,
  CORS_ORIGINS: corsOrigins,
  // How many proxies in front of the API to believe in X-Forwarded-For. 0 trusts none.
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(10).default(0),
  THROTTLE_LIMIT: positive.default(60),
  THROTTLE_TTL_SECONDS: positive.default(60),
});

export class EnvError extends Error {
  override readonly name = 'EnvError';
}

// Messages name variables and reasons only: values can hold secrets.
function describeProblems(error: z.ZodError): string {
  const problems = error.issues.map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`);
  return `Invalid environment, the app will not start. ${problems.join('; ')}`;
}

function toDbConfig(values: z.infer<typeof dbSchema>): DbConfig {
  return {
    host: values.DB_HOST,
    port: values.DB_PORT,
    name: values.DB_NAME,
    user: values.DB_USER,
    password: values.DB_PASSWORD,
    ssl: values.DB_SSL === 'true',
  };
}

function parse<T>(schema: z.ZodType<T>, env: Record<string, string | undefined>): T {
  const parsed = schema.safeParse(env);
  if (!parsed.success) throw new EnvError(describeProblems(parsed.error));
  return parsed.data;
}

// For tools that only reach the database, such as drizzle-kit.
export function loadDbEnv(env: Record<string, string | undefined>): DbConfig {
  return toDbConfig(parse(dbSchema, env));
}

export function loadEnv(env: Record<string, string | undefined>): AppConfig {
  const values = parse(envSchema, env);
  return {
    nodeEnv: values.NODE_ENV,
    port: values.PORT,
    logLevel: values.LOG_LEVEL,
    db: toDbConfig(values),
    corsOrigins: values.CORS_ORIGINS,
    trustProxyHops: values.TRUST_PROXY_HOPS,
    throttle: { limit: values.THROTTLE_LIMIT, ttlMs: values.THROTTLE_TTL_SECONDS * 1000 },
  };
}
