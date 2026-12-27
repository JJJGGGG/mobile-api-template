import type { Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { HealthController } from './health.controller';
import { FakeHealthRepository } from './health.repository.fake';
import { HealthService } from './health.service';

function setup() {
  const repository = new FakeHealthRepository();
  const status = vi.fn();
  const controller = new HealthController(new HealthService(repository, '1.0.0'));
  const locals: Record<string, unknown> = {};
  return { repository, status, locals, controller, response: { status, locals } as unknown as Response };
}

describe('HealthController', () => {
  it('returns the live response', () => {
    const { controller } = setup();
    expect(controller.live()).toEqual({ status: 'ok', version: '1.0.0' });
  });

  it.each([
    [true, 200, 'ok'],
    [false, 503, 'error'],
  ])('with a database reachable=%s answers %i', async (reachable, code, health) => {
    const { repository, status, controller, response } = setup();
    repository.reachable = reachable;
    expect((await controller.ready(response)).status).toBe(health);
    expect(status).toHaveBeenCalledWith(code);
  });

  it('reports the failing check for the log, only when not ready', async () => {
    const { repository, locals, controller, response } = setup();
    await controller.ready(response);
    expect(locals).toEqual({});

    repository.reachable = false;
    await controller.ready(response);
    expect(locals).toEqual({ failedChecks: ['database'] });
  });
});
