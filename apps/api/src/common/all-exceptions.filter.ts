import { type ArgumentsHost, Catch, type ExceptionFilter } from '@nestjs/common';
import type { Request, Response } from 'express';
import { errorBody, statusOf } from './errors';

// Every error leaves as the same body (ErrorResponse), with nothing taken from the exception but its
// status. Logged through req.log, which has the request id even when the body parser failed.
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const req = http.getRequest<Request>();
    const status = statusOf(exception);
    if (status >= 500) req.log.error({ err: exception, status }, 'Request failed');
    const response = http.getResponse<Response>();
    // A response already started can't be replaced, only cut off.
    if (response.headersSent) response.destroy();
    else response.status(status).json(errorBody(status, String(req.id)));
  }
}
