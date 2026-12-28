import { loadEnv, parseEnv } from './env';

describe('the env of the variants without an API', () => {
  it('starts without EXPO_PUBLIC_API_URL, pointed at an address that never resolves', () => {
    const noApi = { ok: true, env: { apiUrl: 'https://api.invalid' } };
    expect(loadEnv()).toEqual(noApi);
    expect(parseEnv({ apiUrl: undefined }, { allowHttp: false })).toEqual(noApi);
  });
});
