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
  const literal = pathsOf(event, toolInput).find(namesEnvFile);
  if (literal) return `"${literal}" names an env file`;
  return grepGlobProblem(event.tool_name, toolInput.glob);
}

// Every path and path glob of the call, and what its symlinks point to.
function pathsOf(event, toolInput) {
  const files = [toolInput.file_path, toolInput.notebook_path, toolInput.path];
  // Glob's `pattern` is a path glob; Grep's `pattern` is a content regex and is not checked.
  const pattern = event.tool_name === 'Glob' ? toolInput.pattern : undefined;
  return [...files, toolInput.glob, pattern, ...files.map((path) => linkTarget(path, event.cwd))];
}

function namesEnvFile(value) {
  return typeof value === 'string' && expandBraces(value).some(hasEnvSegment);
}

function grepGlobProblem(tool, glob) {
  if (tool !== 'Grep' || glob === undefined || SIMPLE_GREP_GLOB.test(glob)) return null;
  return `the Grep glob "${glob}" is not a simple source-file glob such as "src/**/*.{ts,tsx}"`;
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
