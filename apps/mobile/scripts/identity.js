// The app's identity, from app-identity.json in the repo root: the only place it is written.
/* global __dirname */
const fs = require('node:fs');
const path = require('node:path');
const { E2E_ID_SUFFIX, E2E_SCHEME_SUFFIX } = require('../plugins/with-build-variant');

const FILE = 'app-identity.json';

/** Searches upwards, because Stryker runs the app from a copy inside it. */
function readIdentity(from = __dirname) {
  const file = path.join(from, FILE);
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8'));
  const parent = path.dirname(from);
  if (parent === from) throw new Error(`No ${FILE} in this folder or above it.`);
  return readIdentity(parent);
}

/** The id and URL scheme of the e2e build, which installs next to the development build. */
function e2eIdentity({ appId, scheme }) {
  return { appId: `${appId}${E2E_ID_SUFFIX}`, scheme: `${scheme}${E2E_SCHEME_SUFFIX}` };
}

module.exports = { readIdentity, e2eIdentity };
