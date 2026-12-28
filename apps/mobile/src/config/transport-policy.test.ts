import { allowsHttp } from './transport-policy';

describe('allowsHttp', () => {
  it('is false without a build variant', () => {
    expect(allowsHttp).toBe(false);
  });
});
