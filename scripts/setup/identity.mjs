// The values of app-identity.json: how they are derived from the name, and what each may be.

// Java keywords and literals, which no segment of an Android package may be.
const RESERVED = new Set(
  (
    'abstract assert boolean break byte case catch char class const continue default do double else enum extends ' +
    'false final finally float for goto if implements import instanceof int interface long native new null package ' +
    'private protected public return short static strictfp super switch synchronized this throw throws transient ' +
    'true try void volatile while'
  ).split(' '),
);
// Schemes that another app or the system answers.
const TAKEN_SCHEMES = new Set(['http', 'https', 'exp', 'exps', 'file', 'mailto', 'tel']);

/** What Enter keeps: the name and reverse domain of app-identity.json. */
export function defaultsFrom({ displayName, appId }) {
  return { name: displayName, domain: appId.split('.').slice(0, -1).join('.') };
}

export function slugOf(name) {
  return name
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function deriveIdentity(name, domain) {
  const slug = slugOf(name);
  const word = slug.replaceAll('-', '');
  return { displayName: name, slug, scheme: word, appId: `${domain}.${word}` };
}

// Lowercase letters and digits only: Android refuses a hyphen and iOS an underscore.
const isSegment = (segment) => /^[a-z][a-z0-9]*$/.test(segment) && !RESERVED.has(segment);
const hasSegments = (value, atLeast) => value.split('.').length >= atLeast && value.split('.').every(isSegment);
const unless = (valid, message) => (valid ? undefined : message);

/** Per field, what is wrong with a value, or undefined. */
export const problemWith = {
  name: (value) => unless(value.trim() !== '' && !/\p{Cc}/u.test(value), 'Give a name on one line.'),
  domain: (value) => unless(hasSegments(value, 2), 'Use a reverse domain such as com.example: lowercase letters and digits.'),
  slug: (value) => unless(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(value), 'Use lowercase letters, digits and single hyphens.'),
  scheme: (value) =>
    unless(
      /^[a-z][a-z0-9+.-]*$/.test(value) && !TAKEN_SCHEMES.has(value),
      'Start with a letter, then lowercase letters, digits, + . or -. Not a scheme such as https or exp.',
    ),
  appId: (value) =>
    unless(hasSegments(value, 3), 'Use a reverse domain and a name, such as com.example.app: lowercase letters and digits.'),
};
