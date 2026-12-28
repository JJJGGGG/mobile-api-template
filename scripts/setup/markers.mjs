// Blocks of a file that belong to a part: a `part:api` comment, the lines, an `end:part` comment.
// `part:api+mobile` stays only when both do. `part:template` never stays.

/** The parts an app can keep. Another app, such as apps/web, is one more entry here and in parts.mjs. */
export const PART_NAMES = ['mobile', 'api'];
const KNOWN = new Set([...PART_NAMES, 'template']);

const START = /^\s*(?:<!--|#|\/\/)\s*part:([a-z+]+)\s*(?:-->)?\s*$/;
const END = /^\s*(?:<!--|#|\/\/)\s*end:part\s*(?:-->)?\s*$/;

function namesOf(marker, line) {
  const names = marker.split('+');
  if (!names.every((name) => KNOWN.has(name))) throw new Error(`Unknown part in: ${line}`);
  return names;
}

function hasMarkers(text) {
  return text.split('\n').some((line) => START.test(line) || END.test(line));
}

/** The text without the blocks of dropped parts, and without any marker line. */
export function stripParts(text, kept) {
  if (!hasMarkers(text)) return text;
  const out = [];
  let block;
  for (const line of text.split('\n')) {
    const start = START.exec(line);
    if (start) {
      if (block) throw new Error(`A block inside a block: ${line}`);
      block = { keep: namesOf(start[1], line).every((name) => kept.has(name)) };
    } else if (END.test(line)) {
      if (!block) throw new Error('An end:part without its part.');
      block = undefined;
    } else if (!block || block.keep) out.push(line);
  }
  if (block) throw new Error('A part without its end:part.');
  const body = out.join('\n').replace(/\n{3,}/g, '\n\n').replace(/\n+$/, '');
  return body && `${body}\n`;
}
