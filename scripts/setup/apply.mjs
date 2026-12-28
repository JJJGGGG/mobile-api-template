// Turns the template into the app that was asked for.
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, readdirSync, readFileSync, rmdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { PART_NAMES, stripParts } from './markers.mjs';
import { PARTS, TEMPLATE } from './parts.mjs';
import { composeClaudeMd, composeReadme } from './titles.mjs';

export const droppedParts = (kept) => PART_NAMES.filter((name) => !kept.includes(name));

const isFile = (target) => lstatSync(target, { throwIfNoEntry: false })?.isFile() === true;

/** Every file Git tracks or would add that is there: never a link, or an ignored one such as .env. */
export function repoFiles(root) {
  const list = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: root });
  return list.toString().split('\0').filter((file) => file && isFile(path.join(root, file)));
}

/** What `git status` reports, untracked files included whatever the user's settings. */
export function uncommittedChanges(root) {
  return execFileSync('git', ['status', '--porcelain', '--untracked-files=all'], { cwd: root }).toString();
}

/** The ignored files under these paths, installed packages aside: deleting them can't be undone. */
export function ignoredIn(root, paths) {
  const args = ['ls-files', '-z', '--others', '--ignored', '--exclude-standard', '--directory', '--', ...paths];
  const list = execFileSync('git', args, { cwd: root }).toString().split('\0');
  return list.filter((file) => file && !file.endsWith('node_modules/'));
}

function editFile(root, file, edit) {
  const target = path.join(root, file);
  if (!existsSync(target)) return;
  const before = readFileSync(target, 'utf8');
  const after = edit(before);
  if (after !== before) writeFileSync(target, after);
}

function replaceText(root, [file, from, to]) {
  editFile(root, file, (text) => {
    if (!text.includes(from)) throw new Error(`${file} no longer holds "${from}" (scripts/setup/parts.mjs).`);
    return text.replace(from, to);
  });
}

/** Deletes a key, or one value of a key that holds a list. */
function removeFromJson(root, { file, key, value }) {
  editFile(root, file, (text) => {
    const json = JSON.parse(text);
    const parent = key.slice(0, -1).reduce((object, name) => object[name], json);
    const last = key.at(-1);
    if (value === undefined) delete parent[last];
    else parent[last] = parent[last].filter((item) => item !== value);
    return `${JSON.stringify(json, null, 2)}\n`;
  });
}

/** A folder that held only what was removed, such as scripts/, goes too. */
function removePath(root, file) {
  rmSync(path.join(root, file), { recursive: true, force: true });
  const folder = path.join(root, path.dirname(file));
  if (existsSync(folder) && readdirSync(folder).length === 0) rmdirSync(folder);
}

function remove(root, { replace, json, paths }) {
  replace.forEach((entry) => replaceText(root, entry));
  json.forEach((entry) => removeFromJson(root, entry));
  paths.forEach((file) => removePath(root, file));
}

export function applyAnswers(root, { parts, identity }) {
  [TEMPLATE, ...droppedParts(parts).map((name) => PARTS[name])].forEach((part) => remove(root, part));
  const kept = new Set(parts);
  for (const file of repoFiles(root)) {
    editFile(root, file, (text) => stripParts(text, kept));
  }
  writeFileSync(path.join(root, 'app-identity.json'), `${JSON.stringify(identity, null, 2)}\n`);
  editFile(root, 'README.md', (text) => composeReadme(text, identity.displayName));
  editFile(root, 'CLAUDE.md', (text) => composeClaudeMd(text, identity.displayName));
}
