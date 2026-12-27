import { Logger } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { DbModule, logClientError } from './db.module';

describe('logClientError', () => {
  it("logs the error's name and never its message", () => {
    const log = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    logClientError(new TypeError('secret row value'));
    expect(log).toHaveBeenCalledWith('Database client error: TypeError');
    log.mockRestore();
  });
});

describe('DbModule', () => {
  it('closes the database client when the app shuts down', async () => {
    const close = vi.fn(async () => {});
    await new DbModule({ db: {} as never, close }).onApplicationShutdown();
    expect(close).toHaveBeenCalledOnce();
  });
});
