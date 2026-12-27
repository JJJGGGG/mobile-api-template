import { loadEnv, parseEnv } from './env';

const mockPolicy = { allowsHttp: true };
jest.mock('./transport-policy', () => ({
  get allowsHttp() {
    return mockPolicy.allowsHttp;
  },
}));

const parse = (apiUrl: string | undefined, allowHttp = true) => parseEnv({ apiUrl }, { allowHttp });

describe('parseEnv', () => {
  it('accepts an http URL in development and strips trailing slashes', () => {
    expect(parse('http://10.0.2.2:3000/')).toEqual({ ok: true, env: { apiUrl: 'http://10.0.2.2:3000' } });
  });

  it('accepts an https URL in any build', () => {
    expect(parse('https://api.example.com/v1', false)).toEqual({
      ok: true,
      env: { apiUrl: 'https://api.example.com/v1' },
    });
  });

  it('rejects http outside development', () => {
    expect(parse('http://api.example.com', false)).toEqual({
      ok: false,
      reason: 'EXPO_PUBLIC_API_URL must use https in this build',
    });
  });

  it.each([undefined, '', 'not a url', 'ftp://example.com'])('rejects %p', (value) => {
    expect(parse(value).ok).toBe(false);
  });

  it('accepts an @ after the host', () => {
    expect(parse('https://example.com/@team').ok).toBe(true);
  });

  it('trims whitespace around the value', () => {
    expect(parse('  https://api.example.com/\n', false)).toEqual({ ok: true, env: { apiUrl: 'https://api.example.com' } });
  });

  it.each([
    'https://user:secret@example.com',
    'https:///user:secret@example.com',
    'https:////user:secret@example.com',
  ])('rejects the credentials in %s without echoing them', (url) => {
    const result = parse(url);
    expect(result).toEqual({ ok: false, reason: 'EXPO_PUBLIC_API_URL must not contain credentials' });
  });
});

describe('loadEnv', () => {
  const original = process.env.EXPO_PUBLIC_API_URL;
  afterEach(() => {
    mockPolicy.allowsHttp = true;
    if (original === undefined) delete process.env.EXPO_PUBLIC_API_URL;
    else process.env.EXPO_PUBLIC_API_URL = original;
  });

  it('allows http when the transport policy does', () => {
    process.env.EXPO_PUBLIC_API_URL = 'http://10.0.2.2:3000';
    expect(loadEnv().ok).toBe(true);
  });

  it('rejects http when the transport policy forbids it', () => {
    mockPolicy.allowsHttp = false;
    process.env.EXPO_PUBLIC_API_URL = 'http://10.0.2.2:3000';
    expect(loadEnv().ok).toBe(false);
  });
});
