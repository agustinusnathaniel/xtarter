import path from 'node:path';
import { journeyDir, sh, shOk } from '@test/helpers/e2e.js';
import { afterAll, beforeAll, describe, expect, test } from 'vite-plus/test';

// Installs third-party agent skills from GitHub, which has nothing to do with
// whether the project still works.
const SKIP = '--skip agent/skills-install';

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
    app = path.join(journey.dir, 'app');
    await shOk(
      journey.dir,
      'npx --yes create-vite@latest app --template react-ts --no-interactive'
    );
    await shOk(app, 'pnpm install');
    await shOk(app, 'git init --quiet');
    await shOk(app, 'git add --all');
    await shOk(app, 'git commit --quiet --message start');
  });

  afterAll(() => remove());

  test('init applies every task', async () => {
    const { code, stderr, stdout } = await sh(
      app,
      `xtarterize init --yes --json ${SKIP}`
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

  test('a second run changes nothing', async () => {
    await shOk(app, 'git add --all');
    await shOk(app, 'git commit --quiet --no-verify --message init');
    await shOk(app, `xtarterize sync --yes ${SKIP}`);
    expect(await shOk(app, 'git status --short')).toBe('');
  });

  test('undo puts the tracked files back', async () => {
    await shOk(app, 'xtarterize undo');
    // Undo does not uninstall packages or drop the line that ignores its own
    // backups, and stats.html comes from the build above.
    expect(
      await shOk(
        app,
        'git diff --name-only HEAD~1 -- . :!pnpm-lock.yaml :!.gitignore :!stats.html'
      )
    ).toBe('');
  });
});
