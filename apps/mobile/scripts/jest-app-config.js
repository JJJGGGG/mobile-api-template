// Jest leaves Constants.expoConfig empty; the app reads its name and scheme there. This fills it
// from the real config, as a build does.
/* global jest */
jest.mock('expo-constants', () => {
  const actual = jest.requireActual('expo-constants');
  const expoConfig = require('../app.config')({ config: require('../app.json').expo });
  return { ...actual, __esModule: true, default: { ...actual.default, expoConfig } };
});
