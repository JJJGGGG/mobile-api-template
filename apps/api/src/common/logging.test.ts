import type { IncomingMessage, ServerResponse } from 'node:http';
import type { LogFn } from 'pino';
import { describe, expect, it, vi } from 'vitest';
import {
  allowedFields,
  createHttpLogging,
  exitOnUncaughtError,
  logLevelFor,
  pathOf,
  serializers,
  withoutErrorText,
} from './logging';

describe('pathOf', () => {
  it.each([
    ['/health', '/health'],
    ['/a/b?x=1&y=2#frag', '/a/b'],
    ['/a#frag', '/a'],
    [undefined, ''],
  ])('turns %s into %s', (url, expected) => {
    expect(pathOf(url)).toBe(expected);
  });
});

describe('serializers', () => {
  it('logs the request id, method and path only', () => {
    const req = { id: 'r1', method: 'POST', originalUrl: '/x?token=hidden', headers: { cookie: 'hidden' } };
    expect(serializers.req(req as unknown as IncomingMessage)).toEqual({ id: 'r1', method: 'POST', path: '/x' });
  });

  it('logs the status code only for a response', () => {
    const res = { statusCode: 201, getHeaders: () => ({ 'set-cookie': 'hidden' }) };
    expect(serializers.res(res as unknown as ServerResponse)).toEqual({ statusCode: 201 });
  });

  it("logs an error's class and stack frames, not its message, even a message that looks like a frame", () => {
    class DatabaseError extends Error {}
    const { type, stack } = serializers.err(new DatabaseError('row\n    at hidden'));
    expect(type).toBe('DatabaseError');
    expect(stack?.length).toBeGreaterThan(0);
    expect(stack?.join()).not.toContain('hidden');
  });

  it('drops message lines that look like frames when the message is not in the stack', () => {
    const error = Object.assign(new Error(), { stack: 'Error: x\n    at hidden\n    at run (app.js:1:2)' });
    expect(serializers.err(error)).toMatchObject({ stack: ['    at run (app.js:1:2)'] });
  });

  it('logs only the type of something thrown that is not an Error', () => {
    expect(serializers.err('hidden')).toEqual({ type: 'string' });
  });
});

describe('withoutErrorText', () => {
  const error = new Error('hidden');

  it.each<[string, Parameters<LogFn>]>([
    ['an error on its own', [error]],
    ['an error in the fields', [{ err: error }]],
    ['an error in the fields with no text', [{ err: error }, undefined]],
    ['a message with its stack trace', [{ context: 'A' }, 'hidden', 'Error: hidden\n    at x (y.js:1:1)']],
    ['a message with the trace as its context', [{ context: 'Error: hidden\n    at x (y.js:1:1)' }, 'hidden']],
    ['a string that Nest caught', [{ context: 'ExceptionHandler' }, 'hidden']],
    ['a failure to listen', [{ context: 'NestApplication' }, 'listen EADDRINUSE']],
  ])('replaces the text of %s', (_name, args) => {
    expect(withoutErrorText(args, 50)[1]).toBe('Error');
  });

  it.each<[string, Parameters<LogFn>]>([
    ['a plain message', [{ context: 'A' }, 'started']],
    ["Nest's own start message", [{ context: 'NestApplication' }, 'started']],
    ['an error with a text of our own', [{ err: error }, 'Request failed']],
  ])('keeps %s', (_name, args) => {
    expect(withoutErrorText(args, 30)).toEqual(args);
  });
});

describe('allowedFields', () => {
  it('keeps the listed fields and drops the rest', () => {
    const fields = { context: 'A', status: 500, detail: 'hidden', error: new Error('hidden') };
    expect(allowedFields(fields)).toEqual({ context: 'A', status: 500 });
  });

  it('drops fields named like something every object inherits', () => {
    const fields = JSON.parse('{"constructor":"hidden","toString":"hidden","valueOf":"hidden","__proto__":"hidden"}');
    expect(allowedFields(fields)).toEqual({});
  });

  it('drops a listed field of the wrong type', () => {
    expect(allowedFields({ context: { email: 'hidden' }, status: 'hidden', responseTime: 'hidden' })).toEqual({});
  });

  it('keeps failed check names, and drops any other array under that name', () => {
    expect(allowedFields({ failedChecks: ['database'] })).toEqual({ failedChecks: ['database'] });
    expect(allowedFields({ failedChecks: [{ row: 'hidden' }] })).toEqual({});
    expect(allowedFields({ failedChecks: ['Error: hidden\n    at x (y.js:1:1)'] })).toEqual({});
  });

  it('drops a field that holds a stack trace', () => {
    expect(allowedFields({ context: 'Error: hidden\n    at x (y.js:1:1)' })).toEqual({});
  });
});

describe('exitOnUncaughtError', () => {
  it('logs the error through the logger and exits', () => {
    const fatal = vi.fn();
    const target = { on: vi.fn(), exit: vi.fn() };
    exitOnUncaughtError({ logger: { fatal } as never }, target as never);
    const error = new Error('hidden');

    target.on.mock.calls[0]?.[1](error);

    expect(fatal).toHaveBeenCalledWith({ err: error }, 'Uncaught error');
    expect(target.exit).toHaveBeenCalledWith(1);
  });
});

describe('logLevelFor', () => {
  const level = (url: string, statusCode: number, writableEnded = true, method = 'GET') =>
    logLevelFor({ url, method } as IncomingMessage, { statusCode, writableEnded } as ServerResponse);

  it.each([
    ['/health/live', 200, 'silent'],
    ['/health/live', 404, 'info'],
    ['/health/live', 503, 'error'],
    ['/health/ready', 200, 'info'],
  ])('logs %s answering %i at %s', (url, status, expected) => {
    expect(level(url, status)).toBe(expected);
  });

  it('logs another method on the liveness path', () => {
    expect(level('/health/live', 200, true, 'HEAD')).toBe('info');
  });

  it('logs a liveness request the client gave up on', () => {
    expect(level('/health/live', 200, false)).toBe('info');
  });
});

describe('a health check that fails', () => {
  const { customErrorMessage, customErrorObject } = createHttpLogging('info');
  const req = { url: '/health/ready', method: 'GET' } as IncomingMessage;
  const error = new Error('hidden');
  const response = (extra: object = {}) =>
    ({ statusCode: 503, locals: { failedChecks: ['database'] }, ...extra }) as unknown as ServerResponse;

  it('is a warning that names the check and carries no error', () => {
    expect(logLevelFor(req, response())).toBe('warn');
    expect(customErrorMessage?.(req, response(), error)).toBe('health check failed');
    expect(customErrorObject?.(req, response(), error, { err: error })).toEqual({
      err: undefined,
      failedChecks: ['database'],
    });
  });

  it.each([
    ['res.err', { err: error }],
    ['res.errored', { errored: error }],
  ])('stays an error when the response failed too (%s)', (_name, extra) => {
    expect(logLevelFor(req, response(extra), error)).toBe('error');
    expect(customErrorMessage?.(req, response(extra), error)).toBe('request errored');
    expect(customErrorObject?.(req, response(extra), error, { err: error })).toEqual({ err: error });
  });
});
