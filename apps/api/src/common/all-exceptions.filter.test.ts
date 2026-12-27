import { type ArgumentsHost, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { AllExceptionsFilter } from './all-exceptions.filter';

function setup(headersSent = false) {
  const log = { error: vi.fn() };
  const response = { headersSent, status: vi.fn().mockReturnThis(), json: vi.fn(), destroy: vi.fn() };
  const http = { getRequest: () => ({ id: 'r1', log }), getResponse: () => response };
  return { log, response, host: { switchToHttp: () => http } as unknown as ArgumentsHost };
}

describe('AllExceptionsFilter', () => {
  it('answers a client error without logging it', () => {
    const { log, response, host } = setup();
    new AllExceptionsFilter().catch(new NotFoundException('secret'), host);
    expect(response.json).toHaveBeenCalledWith({ statusCode: 404, message: 'Not Found', requestId: 'r1' });
    expect(log.error).not.toHaveBeenCalled();
  });

  it('cuts off a response that had already started', () => {
    const { response, host } = setup(true);
    new AllExceptionsFilter().catch(new Error('x'), host);
    expect(response.destroy).toHaveBeenCalled();
    expect(response.status).not.toHaveBeenCalled();
  });

  it('logs a server error with the request logger', () => {
    const { log, response, host } = setup();
    const error = new Error('secret');
    new AllExceptionsFilter().catch(error, host);
    expect(response.status).toHaveBeenCalledWith(500);
    expect(log.error).toHaveBeenCalledWith({ err: error, status: 500 }, 'Request failed');
  });
});
