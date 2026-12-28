import { HealthUnavailableError } from './model';

describe('HealthUnavailableError', () => {
  it('names the problem in its message, and nothing else', () => {
    expect(new HealthUnavailableError('server').message).toBe('Health check failed: server');
  });
});
