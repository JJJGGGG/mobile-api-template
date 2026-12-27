import { Module } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { ERROR_MARKER } from './fixtures/boom.module';
import { createLogSink, freshModules, testEnv } from './helpers/create-test-app';

@Module({
  providers: [
    {
      provide: 'BROKEN',
      useFactory: () => {
        throw new TypeError(`cannot build, ${ERROR_MARKER}`);
      },
    },
  ],
})
class BrokenModule {}

describe('a failure while building the app', () => {
  it("is thrown to the caller, and logs the error's class and frames without its message", async () => {
    const { createApp, loadEnv } = await freshModules();
    const { stream, logs, rawLogs } = createLogSink();

    await expect(createApp(loadEnv(testEnv), { logStream: stream, extraModules: [BrokenModule] })).rejects.toThrow();

    expect(logs()).toContainEqual(
      expect.objectContaining({
        context: 'ExceptionHandler',
        err: { type: 'TypeError', stack: expect.arrayContaining([expect.stringContaining('at ')]) },
      }),
    );
    expect(rawLogs()).not.toContain(ERROR_MARKER);
  });
});

@Module({
  providers: [
    {
      provide: 'BROKEN_STRING',
      useFactory: () => {
        throw `cannot build, ${ERROR_MARKER}`;
      },
    },
  ],
})
class ThrowsStringModule {}

@Module({
  providers: [
    {
      provide: 'BROKEN_SHUTDOWN',
      useValue: {
        onApplicationShutdown: () => Promise.reject(new Error(`cannot close, ${ERROR_MARKER}`)),
      },
    },
  ],
})
class BrokenShutdownModule {}

describe('other errors that Nest logs itself', () => {
  async function start(extraModule: unknown) {
    const { createApp, loadEnv } = await freshModules();
    const sink = createLogSink();
    const options = { logStream: sink.stream, extraModules: [extraModule as never] };
    return { sink, app: createApp(loadEnv(testEnv), options) };
  }

  it('keeps a thrown string out of the log', async () => {
    const { sink, app } = await start(ThrowsStringModule);
    await expect(app).rejects.toBeDefined();
    expect(sink.logs()).toContainEqual(expect.objectContaining({ context: 'ExceptionHandler', msg: 'Error' }));
    expect(sink.rawLogs()).not.toContain(ERROR_MARKER);
  });

  // Nest passes these with no context, so the adapter takes the stack trace for one.
  it('keeps the message of a shutdown error out of the log', async () => {
    const { sink, app } = await start(BrokenShutdownModule);
    const built = await app;
    await built.init();
    await built.close().catch(() => {});
    expect(sink.logs().some((line) => line.level === 50)).toBe(true);
    expect(sink.rawLogs()).not.toContain(ERROR_MARKER);
  });
});
