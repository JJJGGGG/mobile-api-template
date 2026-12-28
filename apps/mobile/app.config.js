// Lays the app's identity (app-identity.json) over the rest of the config, which is in app.json.
const { readIdentity } = require('./scripts/identity');

module.exports = ({ config }) => {
  const { displayName, slug, scheme, appId } = readIdentity();
  return {
    ...config,
    name: displayName,
    slug,
    scheme,
    ios: { ...config.ios, bundleIdentifier: appId },
    android: { ...config.android, package: appId },
  };
};
