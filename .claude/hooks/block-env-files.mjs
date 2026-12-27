// PreToolUse hook: blocks file tools from touching env files. Any path, glob or Glob
// pattern with a segment whose name starts or ends with ".env" (any case) is blocked, except
// ".env.example". A Grep `glob` whose file-name part could match an env file name, such
// as ".e*" or "*.local", is blocked too, because Grep returns file contents.
// Symlinks are also judged by what they point to.
// It sees only the tool's arguments, not its results, so a search over a whole directory
// still depends on the tool skipping gitignored and hidden files.

import { realpathSync } from 'node:fs';
import { resolve } from 'node:path';

const ALLOWED = '.env.example';
// Env file names a Grep glob is tested against; add new ones here.
const SAMPLE_ENV_NAMES = [
  '.env',
  '.envrc',
  '.env.local',
  '.env.development',
  '.env.development.local',
  '.env.test',
  '.env.test.local',
  '.env.preview',
  '.env.staging',
  '.env.prod',
  '.env.production',
  '.env.production.local',
  'prod.env',
  'local.env',
];

let input = '';
for await (const chunk of process.stdin) input += chunk;

try {
  const reason = findEnvReference(JSON.parse(input));
  if (reason) block(reason);
} catch {
  block('the hook input could not be read'); // fail closed: this hook guards secrets
}

function findEnvReference(event) {
  if (typeof event !== 'object' || event === null) throw new TypeError('hook input is not an object');
  const toolInput = event.tool_input ?? {};
  // Glob's `pattern` is a path glob; Grep's `pattern` is a content regex and is not checked.
  const paths = [toolInput.file_path, toolInput.notebook_path, toolInput.path, ...splitGlobs(toolInput.glob)];
  if (event.tool_name === 'Glob') paths.push(toolInput.pattern);

  paths.push(...[toolInput.file_path, toolInput.notebook_path, toolInput.path].map((path) => linkTarget(path, event.cwd)));

  const literal = paths.find((value) => typeof value === 'string' && expandBraces(value).some(hasEnvSegment));
  if (literal) return `"${literal}" names an env file`;
  if (event.tool_name === 'Grep' && typeof toolInput.glob === 'string' && globMatchesEnvFile(toolInput.glob)) {
    return `the Grep glob "${toolInput.glob}" can match an env file`;
  }
  return null;
}

// Returns the real path behind a symlink, or nothing when there is no file to resolve.
function linkTarget(path, cwd = process.cwd()) {
  if (typeof path !== 'string') return undefined;
  try {
    return realpathSync(resolve(cwd, path));
  } catch {
    return undefined; // a new or missing file: its own name is checked
  }
}

// "*.ts,*.local *.md" -> ["*.ts", "*.local", "*.md"]. Commas and spaces inside braces,
// nested or not, don't split. With unbalanced braces every piece is checked on its own.
function splitGlobs(value) {
  if (typeof value !== 'string') return [];
  const globs = [''];
  let depth = 0;
  for (const char of value) {
    if (char === '{') depth += 1;
    if (char === '}') depth -= 1;
    if (depth === 0 && /[\s,]/.test(char)) globs.push('');
    else globs[globs.length - 1] += char;
  }
  return depth === 0 ? globs.filter(Boolean) : value.split(/[\s,{}]+/).filter(Boolean);
}

// "*.{ts,local}" -> ["*.ts", "*.local"]. Expands the first group, then recurses.
function expandBraces(value) {
  const match = /\{([^{}]*)\}/.exec(value);
  if (!match) return [value];
  const before = value.slice(0, match.index);
  const after = value.slice(match.index + match[0].length);
  return match[1].split(',').flatMap((option) => expandBraces(`${before}${option}${after}`));
}

function hasEnvSegment(path) {
  return path
    .split(/[/\\]/)
    .map((segment) => segment.toLowerCase())
    .some((segment) => (segment.startsWith('.env') || segment.endsWith('.env')) && segment !== ALLOWED);
}

// Checks the file-name part of each expansion against sample env file names.
// Ripgrep's `*` also matches names that start with a dot.
function globMatchesEnvFile(glob) {
  return splitGlobs(glob).flatMap(expandBraces).some((expansion) => {
    const regex = globSegmentToRegex(expansion.split(/[/\\]/).pop());
    return SAMPLE_ENV_NAMES.some((name) => regex.test(name));
  });
}

function globSegmentToRegex(segment) {
  // Ripgrep negates a class with "[^" or "[!"; normalize to "[!" so "^" is escaped elsewhere.
  const source = segment
    .replace(/\[\^/g, '[!')
    .replace(/[.+^$()|\\]/g, '\\$&')
    .replace(/\*+/g, '.*')
    .replace(/\?/g, '.')
    .replace(/\[!/g, '[^');
  return new RegExp(`^${source}$`, 'i');
}

function block(reason) {
  process.stderr.write(`Blocked: ${reason}. Env files may hold secrets; only .env.example may be read or edited.\n`);
  process.exit(2); // exit code 2 = the tool call is blocked and Claude sees the reason
}
