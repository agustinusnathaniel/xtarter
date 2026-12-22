import path from 'node:path';
import { journeyDir, sh, shOk } from '@test/helpers/e2e.js';
import { afterAll, beforeAll, describe, expect, test } from 'vite-plus/test';

describe('create-xtarter-app', () => {
  let dir = '';
  let app = '';
  let remove = async () => {};

  beforeAll(async () => {
    ({ dir, remove } = await journeyDir());
    app = path.join(dir, 'app');
  });

  afterAll(() => remove());

  test('scaffolds the default template and installs it', async () => {
    const { code, stderr, stdout } = await sh(
      dir,
      'create-xtarter-app app --yes --json'
    );
    expect(JSON.parse(stdout), stderr).toMatchObject({
      dependenciesInstalled: true,
      success: true,
    });
    expect(code).toBe(0);
  });

  test('leaves a clean git repository', async () => {
    expect(await shOk(app, 'git status --short')).toBe('');
    expect(await shOk(app, 'git log --oneline')).not.toBe('');
  });

  test('the new app builds', async () => {
    await shOk(app, 'pnpm run build');
  });

  test('xtarterize can check the new app', async () => {
    const { stdout } = await sh(app, 'xtarterize check --json');
    expect(JSON.parse(stdout)).toMatchObject({ errors: [] });
  });
});
