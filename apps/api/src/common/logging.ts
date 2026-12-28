import type { IncomingMessage, ServerResponse } from 'node:http';
import pino, { type DestinationStream, type LogFn } from 'pino';
import type { Options } from 'pino-http';
import { z } from 'zod';
import type { AppConfig } from '../config/env';

export const HTTP_LOGGING = Symbol('HTTP_LOGGING');
export const REQUEST_ID_HEADER = 'X-Request-Id';

// Probes call this every few seconds, so only its failures are logged.
const QUIET_PATH = '/health/live';
// A line of a stack trace, told apart from message text by the location it ends with.
const STACK_FRAME = /^\s+at .*(:\d+:\d+\)?|\(native\)|\(<anonymous>\)|\(index \d+\))$/;
const STACK_TRACE = /\n\s+at /;

// The path without the query string or fragment: a query can carry tokens.
export function pathOf(url: string | undefined): string {
  return (url ?? '').split(/[?#]/, 1)[0] ?? '';
}

// Frames only: a message can carry row values or connection details. The message is cut out first,
// and only the unbroken run of frames at the end is kept, in case it can't be found.
function stackFrames(error: Error): string[] {
  const stack = (error.stack ?? '').trimEnd();
  const at = error.message ? stack.indexOf(error.message) : -1;
  const lines = (at < 0 ? stack : stack.slice(at + error.message.length)).split('\n');
  return lines.slice(lines.findLastIndex((line) => !STACK_FRAME.test(line)) + 1);
}

// An allowlist: only the fields built here reach the log, so a new header, body field or error
// property can't leak by default.
export const serializers = {
  req: (req: IncomingMessage & { id?: unknown; originalUrl?: string }) => ({
    id: req.id,
    method: req.method,
    path: pathOf(req.originalUrl ?? req.url),
  }),
  res: (res: ServerResponse) => ({ statusCode: res.statusCode }),
  err: (error: unknown) =>
    error instanceof Error
      ? { type: error.constructor.name, stack: stackFrames(error) }
      : { type: typeof error },
};

const isStackTrace = (value: unknown): value is string => typeof value === 'string' && STACK_TRACE.test(value);
const isString = (value: unknown) => typeof value === 'string';
const isNumber = (value: unknown) => typeof value === 'number';
const isObject = (value: unknown) => typeof value === 'object';
const isNameList = (value: unknown) =>
  Array.isArray(value) && value.every((item) => isString(item) && !isStackTrace(item));
// The only fields a line may carry besides the request's, each with the type it must have. Anything
// else handed to a logger, such as the properties of a thrown object, is dropped. A Map, so that a
// field named like something every object inherits (`constructor`) is not taken for a listed one.
const LOG_FIELDS = new Map<string, (value: unknown) => boolean>([
  ['context', isString],
  ['status', isNumber],
  ['responseTime', isNumber],
  ['failedChecks', isNameList],
  // These three are reshaped by their serializers.
  ['err', isObject],
  ['req', isObject],
  ['res', isObject],
]);
// Nest logs what was thrown under these names, which can be a plain string.
const NEST_ERROR_CONTEXTS = ['ExceptionHandler', 'ExceptionsHandler'];
const ERROR_TEXT = 'Error';

export function allowedFields(fields: Record<string, unknown>): Record<string, unknown> {
  const allowed = Object.entries(fields).filter(([key, value]) => LOG_FIELDS.get(key)?.(value) && !isStackTrace(value));
  return Object.fromEntries(allowed);
}

// Nest passes a message and its stack trace as arguments, or the trace as the context.
function withTraceAsError(fields: Record<string, unknown>, rest: unknown[]): Parameters<LogFn> | undefined {
  const trace = [fields.context, ...rest].find(isStackTrace);
  if (!trace) return undefined;
  const message = rest.find((arg): arg is string => typeof arg === 'string' && !isStackTrace(arg));
  const error = Object.assign(new Error(message), { stack: trace });
  return [{ ...fields, err: fields.err ?? error }, ERROR_TEXT];
}

// The text is an error's own when Nest logs what was thrown, or a failure to listen.
function isErrorText(context: unknown, level: number): boolean {
  if (context === 'NestApplication') return level >= Number(pino.levels.values.error);
  return NEST_ERROR_CONTEXTS.includes(String(context));
}

// Pino uses an error's message as the line's text, so the text of an error line is replaced.
export function withoutErrorText(args: Parameters<LogFn>, level: number): Parameters<LogFn> {
  const [first, ...rest] = args;
  if (first instanceof Error) return [{ err: first }, ERROR_TEXT];
  const fields: Record<string, unknown> = typeof first === 'object' ? { ...first } : {};
  const traced = withTraceAsError(fields, rest);
  if (traced) return traced;
  // Nest passes an explicit undefined when it has no stack to add.
  if ('err' in fields && typeof rest[0] !== 'string') return [first, ERROR_TEXT];
  return isErrorText(fields.context, level) ? [first, ERROR_TEXT] : args;
}

function genReqId(_req: IncomingMessage, res: ServerResponse): string {
  // Always a new id: one sent by a client could be forged to confuse a log search.
  const id = globalThis.crypto.randomUUID();
  res.setHeader(REQUEST_ID_HEADER, id);
  return id;
}

// What reportFailedChecks and pino-http leave on a response.
const checkedResponse = z.object({ err: z.unknown().optional(), locals: z.object({ failedChecks: z.array(z.string()) }) });

// Nothing when the response also failed for real: that error must be logged as one.
function failedChecksOf(res: ServerResponse): string[] | undefined {
  const parsed = checkedResponse.safeParse(res);
  if (!parsed.success || parsed.data.err || res.errored) return undefined;
  return parsed.data.locals.failedChecks;
}

// Marks a 503 that a health check answers on purpose, so it is logged as one warning that names the
// checks, without the stack trace pino-http makes up for a 5xx.
export function reportFailedChecks(response: { locals: Record<string, unknown> }, checks: string[]): void {
  response.locals.failedChecks = checks;
}

function isSuccessfulProbe(req: IncomingMessage, res: ServerResponse): boolean {
  const succeeded = res.writableEnded && res.statusCode < 400;
  return succeeded && req.method === 'GET' && pathOf(req.url) === QUIET_PATH;
}

export function logLevelFor(req: IncomingMessage, res: ServerResponse, error?: Error) {
  if (!error && failedChecksOf(res)) return 'warn';
  if (error || res.statusCode >= 500) return 'error';
  return isSuccessfulProbe(req, res) ? 'silent' : 'info';
}

// The options of both the request logger and Nest's logger, so both go through the same allowlist.
export function createHttpLogging(level: AppConfig['logLevel'], stream: DestinationStream = process.stdout): Options {
  const logger = pino(
    {
      level,
      base: null,
      serializers,
      formatters: { log: allowedFields },
      hooks: {
        logMethod(args, method, level) {
          method.apply(this, withoutErrorText(args, level));
        },
      },
    },
    stream,
  );
  return {
    logger,
    serializers,
    wrapSerializers: false,
    genReqId,
    customLogLevel: logLevelFor,
    customErrorMessage: (_req, res) => (failedChecksOf(res) ? 'health check failed' : 'request errored'),
    customErrorObject: (_req, res, _error, fields: object) => {
      const failedChecks = failedChecksOf(res);
      return failedChecks ? { ...fields, err: undefined, failedChecks } : fields;
    },
  };
}

// Node would print an uncaught error whole, message and properties included. This also covers
// unhandled rejections, which Node raises as uncaught exceptions.
export function exitOnUncaughtError(
  logging: Options,
  target: Pick<NodeJS.Process, 'on' | 'exit'> = process,
): void {
  target.on('uncaughtException', (error) => {
    logging.logger?.fatal({ err: error }, 'Uncaught error');
    target.exit(1);
  });
}
