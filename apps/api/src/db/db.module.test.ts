import { Logger } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { DbModule, logClientError } from './db.module';

describe('logClientError', () => {
  it('hands the error itself to the logger, which leaves its message out', () => {
    const log = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    const error = new TypeError('secret row value');
    logClientError(error);
    expect(log).toHaveBeenCalledWith(error);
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
