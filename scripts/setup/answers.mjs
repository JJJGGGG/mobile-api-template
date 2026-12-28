// The questions of `npm run setup`, in order. A flag answers its question; `ask` asks the rest.
import { parseArgs } from 'node:util';
import { deriveIdentity, problemWith } from './identity.mjs';
import { PART_NAMES } from './markers.mjs';

const OPTIONS = {
  parts: { type: 'string' },
  name: { type: 'string' },
  domain: { type: 'string' },
  slug: { type: 'string' },
  scheme: { type: 'string' },
  'app-id': { type: 'string' },
  yes: { type: 'boolean' },
  'delete-ignored': { type: 'boolean' },
};

export function parseFlags(args) {
  return parseArgs({ args, options: OPTIONS }).values;
}

/** Takes every default, and fails on one that isn't valid. */
export const withoutPrompts = {
  parts: async (initial) => initial,
  text: async ({ flag, initial, validate }) => {
    const problem = validate(initial);
    if (problem) throw new Error(`--${flag} is needed: ${problem}`);
    return initial;
  },
  confirm: async () => true,
};

/** Why setup must stop: without prompts, nobody has agreed to lose the ignored files. */
export function refusalOf(flags, lost) {
  if (!flags.yes || flags['delete-ignored'] || lost.length === 0) return undefined;
  return `Nothing was changed: git can't restore ${lost.join(', ')}. Move them, or pass --delete-ignored.`;
}

function checked(flag, value, validate) {
  const problem = validate(value);
  if (problem) throw new Error(`--${flag} "${value}": ${problem}`);
  return value;
}

function partsOf(value) {
  const parts = value.split(',').map((part) => part.trim());
  if (!parts.every((part) => PART_NAMES.includes(part))) {
    throw new Error(`--parts "${value}": name at least one of ${PART_NAMES.join(', ')}.`);
  }
  return PART_NAMES.filter((part) => parts.includes(part));
}

/** One field: from its flag, or else asked, with `initial` offered. */
function field(flags, ask, { id, flag = id, message, initial }) {
  const validate = problemWith[id];
  if (flags[flag] !== undefined) return checked(flag, flags[flag], validate);
  return ask.text({ id, flag, message, initial, validate });
}

async function identityFrom(flags, ask, defaults) {
  const name = (await field(flags, ask, { id: 'name', message: 'App name', initial: defaults.name })).trim();
  const domain = await field(flags, ask, { id: 'domain', message: 'Reverse domain', initial: defaults.domain });
  const derived = deriveIdentity(name, domain);
  const slug = await field(flags, ask, { id: 'slug', message: 'Slug', initial: derived.slug });
  const scheme = await field(flags, ask, { id: 'scheme', message: 'URL scheme', initial: derived.scheme });
  const appId = await field(flags, ask, {
    id: 'appId',
    flag: 'app-id',
    message: 'App id (Android package and iOS bundle id)',
    initial: derived.appId,
  });
  return { displayName: name, slug, scheme, appId };
}

export async function collectAnswers(flags, ask, defaults) {
  const parts = flags.parts === undefined ? await ask.parts(PART_NAMES) : partsOf(flags.parts);
  const identity = await identityFrom(flags, ask, defaults);
  return { parts, identity, confirmed: flags.yes === true || (await ask.confirm({ parts, identity })) };
}
