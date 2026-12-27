import { describe, expect, it } from 'vitest';
import { errorResponseSchema, type ErrorResponse } from './index';

type Equals<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
// Compile-time check: if the inferred type changes, `tsc` fails here.
const typeIsExact: Equals<ErrorResponse, { statusCode: number; message: string; requestId: string }> = true;
void typeIsExact;

describe('errorResponseSchema', () => {
  const valid = { statusCode: 500, message: 'Internal Server Error', requestId: 'req-1' };

  it('accepts a valid payload', () => {
    expect(errorResponseSchema.parse(valid)).toEqual(valid);
  });

  it('ignores unknown fields', () => {
    expect(errorResponseSchema.parse({ ...valid, retryAfter: 5 })).toEqual(valid);
  });

  it.each([
    ['statusCode is missing', { message: 'x', requestId: 'req-1' }],
    ['statusCode is a success code', { ...valid, statusCode: 200 }],
    ['statusCode is above 599', { ...valid, statusCode: 600 }],
    ['statusCode is not an integer', { ...valid, statusCode: 500.5 }],
    ['message is missing', { statusCode: 500, requestId: 'req-1' }],
    ['message is empty', { ...valid, message: '' }],
    ['requestId is missing', { statusCode: 500, message: 'x' }],
    ['requestId is empty', { ...valid, requestId: '' }],
    ['payload is null', null],
  ])('rejects a payload where %s', (_name, payload) => {
    expect(errorResponseSchema.safeParse(payload).success).toBe(false);
  });
});
