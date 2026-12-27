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
}

const port = z.coerce.number().int().min(1).max(65535);
const required = z.string().min(1);

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']),
  PORT: port.default(3000),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  DB_HOST: required,
  DB_PORT: port.default(5432),
  DB_NAME: required,
  DB_USER: required,
  DB_PASSWORD: required,
  // No default, so an unencrypted connection is always a choice someone made.
  DB_SSL: z.enum(['true', 'false']),
});

export class EnvError extends Error {
  override readonly name = 'EnvError';
}

// Messages name variables and reasons only: values can hold secrets.
function describeProblems(error: z.ZodError): string {
  const problems = error.issues.map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`);
  return `Invalid environment, the app will not start. ${problems.join('; ')}`;
}

export function loadEnv(env: Record<string, string | undefined>): AppConfig {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) throw new EnvError(describeProblems(parsed.error));
  const values = parsed.data;
  return {
    nodeEnv: values.NODE_ENV,
    port: values.PORT,
    logLevel: values.LOG_LEVEL,
    db: {
      host: values.DB_HOST,
      port: values.DB_PORT,
      name: values.DB_NAME,
      user: values.DB_USER,
      password: values.DB_PASSWORD,
      ssl: values.DB_SSL === 'true',
    },
  };
}
