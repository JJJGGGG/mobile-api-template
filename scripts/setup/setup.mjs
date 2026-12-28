// `npm run setup`: run once, in a repo created from the template, after `npm install`. It checks the
// dependencies here, because an import of a missing one fails before any code of its file runs.
function isInstalled(name) {
  try {
    import.meta.resolve(name);
    return true;
  } catch {
    return false;
  }
}

if (isInstalled('@clack/prompts')) {
  await import('./run.mjs');
} else {
  console.error('Run npm install first, then npm run setup.');
  process.exitCode = 1;
}
