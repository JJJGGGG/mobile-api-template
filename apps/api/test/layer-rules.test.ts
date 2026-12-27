import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

// Lints a snippet with the real config, so a rule that silently stops matching can't pass unnoticed.
async function ruleIds(filePath: string, code: string): Promise<(string | null)[]> {
  const eslint = new ESLint({ cwd: process.cwd() });
  const [result] = await eslint.lintText(code, { filePath });
  // A file that failed to parse would report no rule, and every "allows" case would pass.
  const broken = result?.messages.find((message) => message.fatal);
  if (broken) throw new Error(broken.message);
  return (result?.messages ?? []).map((message) => message.ruleId).filter((id) => id?.includes('import') || id?.startsWith('boundaries'));
}

const health = 'src/modules/health/health';

describe('layer import rules', () => {
  it.each([
    ['a controller importing its repository', `${health}.controller.ts`, "import './health.repository';"],
    ['a service importing drizzle-orm', `${health}.service.ts`, "import 'drizzle-orm';"],
    ['a service importing the db folder', `${health}.service.ts`, "import '../../db';"],
    ['a service importing its repository as a value', `${health}.service.ts`, "import './health.repository';"],
    ['a model importing Nest', `${health}.model.ts`, "import '@nestjs/common';"],
    ['a model importing its service', `${health}.model.ts`, "import './health.service';"],
    ['a model importing its repository', `${health}.model.ts`, "import './health.repository';"],
    ['a model importing the fake', `${health}.model.ts`, "import './health.repository.fake';"],
    ['a tokens file importing the db folder', `${health}.tokens.ts`, "import '../../db';"],
    ['a repository importing pg', `${health}.repository.ts`, "import 'pg';"],
    ['a repository importing the db client file', `${health}.repository.ts`, "import '../../db/client';"],
    ['a module file importing the db client file', `${health}.module.ts`, "import '../../db/client';"],
    ['the app importing pg', 'src/app.ts', "import 'pg';"],
    ['the db folder importing a module', 'src/db/client.ts', "import '../modules/health';"],
    ['a module reaching into another module', 'src/modules/demo/demo.service.ts', "import '../health/health.service';"],
    ['a module depending on another that the config does not list', 'src/modules/demo/demo.service.ts', "import '../health';"],
  ])('rejects %s', async (_name, filePath, code) => {
    expect(await ruleIds(filePath, code)).not.toEqual([]);
  });

  it.each([
    ['a repository importing the db', `${health}.repository.ts`, "import '../../db';\nimport 'drizzle-orm';"],
    ['a service importing its repository type', `${health}.service.ts`, "import type { HealthRepository } from './health.repository';\nexport type R = HealthRepository;"],
    ['the app module importing a module through its index', 'src/app.module.ts', "import './modules/health';"],
  ])('allows %s', async (_name, filePath, code) => {
    expect(await ruleIds(filePath, code)).toEqual([]);
  });
});
