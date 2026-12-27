import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { errorBody, statusOf } from './errors';

describe('statusOf', () => {
  it.each([
    ['a Nest exception', new BadRequestException(), 400],
    ['an http-errors error', { status: 413, statusCode: 413, expose: true }, 413],
    ['an http-errors shape with no error status', { status: 200, statusCode: 200, expose: true }, 500],
    ['another error that carries a status', Object.assign(new Error('x'), { status: 401 }), 500],
    ['a plain error', new Error('x'), 500],
    ['null', null, 500],
  ])('reads %s', (_name, exception, status) => {
    expect(statusOf(exception)).toBe(status);
  });
});

describe('errorBody', () => {
  it('uses the fixed text of the status', () => {
    expect(errorBody(404, 'r1')).toEqual({ statusCode: 404, message: 'Not Found', requestId: 'r1' });
  });
});
