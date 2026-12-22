import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { journeyDir, sh, shOk } from '@test/helpers/e2e.js';
import { afterAll, beforeAll, describe, expect, test } from 'vite-plus/test';

async function createViteApp(dir: string): Promise<string> {
  const app = path.join(dir, 'app');
  await shOk(
    dir,
    'npx --yes create-vite@latest app --template react-ts --no-interactive'
  );
  await shOk(app, 'pnpm install');
  // A GitHub project also gets the workflow tasks.
  await mkdir(path.join(app, '.github'));
  await writeFile(path.join(app, '.github', 'CODEOWNERS'), '');
  await shOk(app, 'git init --quiet');
  await shOk(app, 'git add --all');
  await shOk(app, 'git commit --quiet --message start');
  return app;
}

/**
 * One project goes through every step in order, as a user's would, so each test
 * depends on the ones before it.
 */
describe('xtarterize on a new Vite app', () => {
  let app = '';
  let remove = async () => {};

  beforeAll(async () => {
    const journey = await journeyDir();
    remove = journey.remove;
    app = await createViteApp(journey.dir);
  });

  afterAll(() => remove());

  test('init applies every task', async () => {
    const { code, stderr, stdout } = await sh(
      app,
      'xtarterize init --yes --json'
    );
    expect(JSON.parse(stdout), stderr).toMatchObject({ errors: [], ok: true });
    expect(code).toBe(0);
  });

  test.each(['build', 'lint', 'typecheck', 'knip'])(
    'pnpm %s passes after init',
    async (script) => {
      await shOk(app, `pnpm run ${script}`);
    }
  );

  test('a clean CI install accepts the lockfile', async () => {
    await shOk(app, 'pnpm install --frozen-lockfile');
  });

  test('pnpm still starts through Corepack 0.35', async () => {
    const corepack = path.join(app, '..', 'corepack');
    await shOk(
      path.dirname(app),
      `npm install --no-audit --no-fund --prefix ${corepack} corepack@0.35.0`
    );
    await shOk(app, `${corepack}/node_modules/.bin/corepack pnpm --version`);
  });

  test('a second run changes nothing', async () => {
    await shOk(app, 'git add --all');
    await shOk(app, 'git commit --quiet --no-verify --message init');
    await shOk(app, 'xtarterize sync --yes');
    expect(await shOk(app, 'git status --short')).toBe('');
  });

  test('undo puts the tracked files back', async () => {
    await shOk(app, 'xtarterize undo');
    // Undo does not uninstall packages or skills, or drop the line that ignores
    // its own backups, and stats.html comes from the build above.
    const kept = [
      // The skills CLI picks its folders from the agents on the machine.
      'agent',
      '.agents',
      '.claude',
      '.gitignore',
      'pnpm-lock.yaml',
      'skills-lock.json',
      'stats.html',
    ].map((file) => `:!${file}`);
    expect(
      await shOk(app, `git diff --name-only HEAD~1 -- . ${kept.join(' ')}`)
    ).toBe('');
  });
});
