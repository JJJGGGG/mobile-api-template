import { STATUS_CODES } from 'node:http';
import type { ErrorResponse } from '@app/contracts';
import { HttpException } from '@nestjs/common';
import { z } from 'zod';

// The shape of the errors Express's body parser raises (a malformed JSON body is a 400).
const httpError = z
  .object({ status: z.number().int().min(400).max(599), statusCode: z.number(), expose: z.boolean() })
  .refine((error) => error.status === error.statusCode);

// Nest's HttpException and http-errors only: any other error that carries a status, such as an
// upstream client's 401, is this server's failure.
export function statusOf(exception: unknown): number {
  if (exception instanceof HttpException) return exception.getStatus();
  const parsed = httpError.safeParse(exception);
  return parsed.success ? parsed.data.status : 500;
}

// The message is the fixed text of the status, never the exception's own message.
export function errorBody(status: number, requestId: string): ErrorResponse {
  return { statusCode: status, message: STATUS_CODES[status] ?? 'Error', requestId };
}
