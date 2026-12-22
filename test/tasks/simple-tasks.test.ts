import { lintStagedTask } from '@tasks/quality/lint-staged.js';
import { npmrcTask } from '@tasks/scripts/npmrc.js';
import {
  fixtureDir,
  fixtureProfile,
  withProject,
} from '@test/helpers/project.js';
import { diffsOf, run } from '@test/helpers/run.js';
import { describe, expect } from 'vite-plus/test';

describe('npmrcTask', () => {
  test('returns expected content in dryRun', async () => {
    const profile = await fixtureProfile('react-vite-tailwind');
    const diffs = await diffsOf(
      npmrcTask,
      fixtureDir('react-vite-tailwind'),
      profile
    );
    expect(diffs[0].filepath).toBe('.npmrc');
    expect(diffs[0].after).toContain('save-exact=true');
  });

  test('apply writes the expected file', async () => {
    await withProject(
      { 'package.json': { name: 'apply-test' } },
      async ({ cwd, profile, readText }) => {
        await run(npmrcTask.apply(cwd, profile));
        await expect(readText('.npmrc')).resolves.toBeDefined();
      }
    );
  });
});

describe('lintStagedTask', () => {
  test('uses biome check by default in dryRun', async () => {
    const profile = await fixtureProfile('react-vite-tailwind');
    const diffs = await diffsOf(
      lintStagedTask,
      fixtureDir('react-vite-tailwind'),
      profile
    );
    const diff = diffs.find((d) => d.filepath === '.lintstagedrc.json');
    expect(diff?.after).toContain('biome check');
  });

  test.each(['eslint', 'prettier'])('leaves %s projects alone', async (dep) => {
    await withProject(
      { 'package.json': { devDependencies: { [dep]: '^9.0.0' }, name: 'p' } },
      async ({ profile }) => {
        expect(lintStagedTask.applicable(profile)).toBe(false);
      }
    );
  });

  test('uses ultracite when present', async () => {
    await withProject(
      {
        'package.json': {
          devDependencies: { ultracite: '^1.0.0' },
          name: 'ultracite-test',
        },
      },
      async ({ cwd, profile }) => {
        const diffs = await diffsOf(lintStagedTask, cwd, profile);
        const diff = diffs.find((d) => d.filepath === '.lintstagedrc.json');
        expect(diff?.after).toContain('ultracite fix');
      }
    );
  });
});
