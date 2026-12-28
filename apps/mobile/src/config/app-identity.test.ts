import type * as AppIdentity from './app-identity';

const load = (expoConfig: object | null) => {
  jest.resetModules();
  jest.doMock('expo-constants', () => ({ __esModule: true, default: { expoConfig } }));
  return require('./app-identity') as typeof AppIdentity;
};

describe('app identity', () => {
  it('is what the Expo config says', () => {
    expect(load({ name: 'Sample App', scheme: 'sample' })).toMatchObject({ appName: 'Sample App', appScheme: 'sample' });
  });

  // No scheme means no link of the app's own is allowed (utils/links/incoming-link.ts).
  it.each([null, {}, { scheme: ['one', 'two'] }])('has no scheme when the config is %j', (expoConfig) => {
    expect(load(expoConfig)).toMatchObject({ appName: '', appScheme: undefined });
  });
});
