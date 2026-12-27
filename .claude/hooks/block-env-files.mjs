// PreToolUse hook: blocks file tools from touching env files. Any path, glob or Glob
// pattern with a segment whose name starts or ends with ".env" (any case) is blocked,
// except ".env.example". Grep returns file contents, so its `glob` must also be a simple
// source-file glob; anything else is blocked rather than interpreted.
// Symlinks are also judged by what they point to.
// It sees only the tool's arguments, not its results, so a search over a whole directory
// still depends on the tool skipping gitignored and hidden files.

import { realpathSync } from 'node:fs';
import { resolve } from 'node:path';

const ALLOWED = '.env.example';
// File types a Grep glob may ask for; add new ones here.
const SOURCE_EXTENSIONS = ['ts', 'tsx', 'js', 'jsx', 'mjs', 'cjs', 'mts', 'cts', 'json', 'md', 'yml', 'yaml'];
const SIMPLE_GREP_GLOB = simpleGrepGlob(SOURCE_EXTENSIONS);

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
  const paths = [toolInput.file_path, toolInput.notebook_path, toolInput.path, toolInput.glob];
  if (event.tool_name === 'Glob') paths.push(toolInput.pattern);

  paths.push(...[toolInput.file_path, toolInput.notebook_path, toolInput.path].map((path) => linkTarget(path, event.cwd)));

  const literal = paths.find((value) => typeof value === 'string' && expandBraces(value).some(hasEnvSegment));
  if (literal) return `"${literal}" names an env file`;
  if (event.tool_name === 'Grep' && toolInput.glob !== undefined && !SIMPLE_GREP_GLOB.test(toolInput.glob)) {
    return `the Grep glob "${toolInput.glob}" is not a simple source-file glob such as "src/**/*.{ts,tsx}"`;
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

// Accepts ".env.example", or one "*.ext" or "*.{ext,ext}" name, optionally under plain,
// "*" or "**" folders.
function simpleGrepGlob(extensions) {
  const extension = `(?:${extensions.join('|')})`;
  const folders = '(?:(?:[\\w.-]+|\\*\\*?)/)*';
  const files = `\\*(?:\\.[\\w-]+)*\\.(?:${extension}|\\{${extension}(?:,${extension})*\\})`;
  return new RegExp(`^(?:(?:\\*\\*/)?\\.env\\.example|${folders}${files})$`);
}

function block(reason) {
  process.stderr.write(`Blocked: ${reason}. Env files may hold secrets; only .env.example may be read or edited.\n`);
  process.exit(2); // exit code 2 = the tool call is blocked and Claude sees the reason
}
