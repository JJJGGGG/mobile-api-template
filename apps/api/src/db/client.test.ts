import net from 'node:net';
import { sql } from 'drizzle-orm';
import { Pool } from 'pg';
import { describe, expect, it, vi } from 'vitest';
import { createDbClient, DB_TIMEOUT_MS, poolConfig } from './client';

const config = { host: '127.0.0.1', port: 5432, name: 'app', user: 'app', password: 'change-me', ssl: false };

describe('poolConfig', () => {
  it('limits how long a connection and a query can take', () => {
    expect(poolConfig(config)).toMatchObject({
      connectionTimeoutMillis: DB_TIMEOUT_MS,
      query_timeout: DB_TIMEOUT_MS,
    });
  });

  it('verifies the server certificate when SSL is on, and uses none when off', () => {
    expect(poolConfig({ ...config, ssl: true }).ssl).toEqual({ rejectUnauthorized: true });
    expect(poolConfig(config).ssl).toBe(false);
  });
});

describe('createDbClient', () => {
  it('hands an idle connection error to the callback instead of crashing', async () => {
    const on = vi.spyOn(Pool.prototype, 'on');
    const onError = vi.fn();
    const client = createDbClient(config, onError);
    const pool = on.mock.contexts[0] as Pool;
    const error = new Error('connection lost');

    pool.emit('error', error);

    expect(onError).toHaveBeenCalledWith(error);
    on.mockRestore();
    await client.close();
  });

  // A server that accepts the connection and then says nothing, like a hung database.
  it('gives up on a database that never answers', async () => {
    const sockets: net.Socket[] = [];
    const server = net.createServer((socket) => sockets.push(socket));
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
    const { port } = server.address() as net.AddressInfo;
    const client = createDbClient({ ...config, port }, vi.fn());
    const started = Date.now();

    await expect(client.db.execute(sql`select 1`)).rejects.toThrow();
    expect(Date.now() - started).toBeLessThan(DB_TIMEOUT_MS * 2);

    await client.close();
    sockets.forEach((socket) => socket.destroy());
    server.close();
  }, 15_000);
});
