import { drizzle } from 'drizzle-orm/node-postgres';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import { Pool, type PoolConfig } from 'pg';
import type { DbConfig } from '../config/env';
import * as schema from './schema';

// Without these, pg waits forever on a database that doesn't answer.
export const DB_TIMEOUT_MS = 3_000;

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

export interface DbClient {
  db: Db;
  close(): Promise<void>;
}

// Explicit, so the certificate is checked whatever the process environment says. Also used by
// drizzle.config.ts, so the app and the migrations connect the same way.
export function sslOption(config: DbConfig): { rejectUnauthorized: true } | false {
  return config.ssl ? { rejectUnauthorized: true } : false;
}

export function poolConfig(config: DbConfig): PoolConfig {
  return {
    host: config.host,
    port: config.port,
    database: config.name,
    user: config.user,
    password: config.password,
    ssl: sslOption(config),
    connectionTimeoutMillis: DB_TIMEOUT_MS,
    query_timeout: DB_TIMEOUT_MS,
  };
}

// The pool connects on the first query, so the app starts without a reachable database.
export function createDbClient(config: DbConfig, onError: (error: Error) => void): DbClient {
  const pool = new Pool(poolConfig(config));
  // An idle client that loses its connection emits 'error'; unhandled, it would crash the process.
  pool.on('error', onError);
  return { db: drizzle(pool, { schema }), close: () => pool.end() };
}
