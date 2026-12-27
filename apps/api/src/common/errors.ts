import { STATUS_CODES } from 'node:http';
import type { ErrorResponse } from '@myapp/contracts';
import { HttpException } from '@nestjs/common';

const isErrorStatus = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 400 && value <= 599;

// The shape of the errors Express's body parser raises (a malformed JSON body is a 400).
function isHttpError(value: unknown): value is { status: number } {
  const { status, statusCode, expose } = (value ?? {}) as Record<string, unknown>;
  return typeof expose === 'boolean' && status === statusCode && isErrorStatus(status);
}

// Nest's HttpException and http-errors only: any other error that carries a status, such as an
// upstream client's 401, is this server's failure.
export function statusOf(exception: unknown): number {
  if (exception instanceof HttpException) return exception.getStatus();
  return isHttpError(exception) ? exception.status : 500;
}

// The message is the fixed text of the status, never the exception's own message.
export function errorBody(status: number, requestId: string): ErrorResponse {
  return { statusCode: status, message: STATUS_CODES[status] ?? 'Error', requestId };
}
