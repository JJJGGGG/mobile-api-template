// The headings setup writes, and the order of the new app's README.

const CHECKLIST = '## Adapt per app';

// A function as the replacement, so a `$` in the name stays as written.
const retitle = (text, name, rest = '') => text.replace(/^# .*?$/m, () => `# ${name}${rest}`);

export function composeClaudeMd(text, name) {
  return retitle(text, name, ' <!-- adapt -->');
}

export function composeReadme(text, name) {
  const [title, ...sections] = text.split(/^(?=## )/m);
  const checklist = sections.find((section) => section.startsWith(CHECKLIST));
  if (!checklist) throw new Error(`README.md has no "${CHECKLIST}" section.`);
  const others = sections.filter((section) => section !== checklist);
  return `${[retitle(title, name), checklist, ...others].map((section) => section.trimEnd()).join('\n\n')}\n`;
}
