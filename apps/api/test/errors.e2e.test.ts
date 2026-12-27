import { errorResponseSchema } from '@myapp/contracts';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ERROR_MARKER } from './fixtures/boom.module';
import { createTestApp, type TestApp } from './helpers/create-test-app';

describe('errors', () => {
  let testApp: TestApp;
  beforeAll(async () => {
    testApp = await createTestApp();
  });
  afterAll(() => testApp.app.close());

  const server = () => request(testApp.app.getHttpServer());
  const linesOf = (id: unknown) => testApp.logs().filter((line) => (line.req as { id?: string } | undefined)?.id === id);

  it('answers an unknown route with the error shape and the request id', async () => {
    const response = await server().get('/nope').expect(404);
    const requestId = response.headers['x-request-id'];
    expect(errorResponseSchema.parse(response.body)).toEqual({ statusCode: 404, message: 'Not Found', requestId });
  });

  it.each(['/boom', '/boom/pg'])('answers %s with a generic 500 that shows nothing of the error', async (path) => {
    const response = await server().get(path).expect(500);
    const requestId = response.headers['x-request-id'];
    expect(response.body).toEqual({ statusCode: 500, message: 'Internal Server Error', requestId });
    const failure = linesOf(requestId).find((line) => line.msg === 'Request failed');
    expect(failure).toMatchObject({ status: 500, err: { type: path === '/boom/pg' ? 'DatabaseError' : 'Error' } });
    expect(testApp.rawLogs()).not.toContain(ERROR_MARKER);
  });

  it('gives a malformed JSON body a 400, an id, a header and a log line', async () => {
    const response = await server().post('/boom/log').set('Content-Type', 'application/json').send('{"broken":');
    const requestId = response.headers['x-request-id'];
    expect(requestId).toBeTruthy();
    expect(response.body).toEqual({ statusCode: 400, message: 'Bad Request', requestId });
    expect(linesOf(requestId)).toContainEqual(expect.objectContaining({ res: { statusCode: 400 } }));
  });

  it('keeps the message of an error logged by Nest code out of the log', async () => {
    const response = await server().post('/boom/log').expect(201);
    const logged = linesOf(response.headers['x-request-id']).filter((line) => line.context === 'Boom');
    expect(logged).toHaveLength(2);
    for (const line of logged) {
      expect(line).toMatchObject({ msg: 'Error', err: { stack: expect.arrayContaining([expect.stringContaining('at ')]) } });
    }
    expect(testApp.rawLogs()).not.toContain(ERROR_MARKER);
  });
});
