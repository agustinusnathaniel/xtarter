import { gitHooksTask } from '@tasks/release/git-hooks.js';
import {
  fixtureDir,
  fixtureProfile,
  withProject,
} from '@test/helpers/project.js';
import { diffsOf, statusOf } from '@test/helpers/run.js';
import { describe, expect } from 'vite-plus/test';

const huskyFiles = {
  '.husky/commit-msg': 'content',
  '.husky/pre-commit': 'content',
  '.husky/pre-push': 'content',
  '.husky/prepare-commit-msg': 'content',
};

const prepareCommitMsgCases: Array<
  [name: string, dep: string, command: string]
> = [
  ['prepare-commit-msg runs czg when it is installed', 'czg', 'czg --hook'],
  [
    'prepare-commit-msg runs cz when commitizen is installed',
    'commitizen',
    ' cz --hook',
  ],
];

describe('gitHooksTask', () => {
  test('creates .husky files in dryRun for non-vite+ projects', async () => {
    await withProject(
      { 'package.json': { name: 'hooks-test', scripts: {} } },
      async ({ cwd, profile }) => {
        const diffs = await diffsOf(gitHooksTask, cwd, profile);
        const filepaths = diffs.map((d) => d.filepath);
        expect(filepaths).toContain('.husky/commit-msg');
        expect(filepaths).toContain('.husky/prepare-commit-msg');
        expect(filepaths).toContain('.husky/pre-commit');
        expect(filepaths).toContain('.husky/pre-push');
      }
    );
  });

  test('uses turbo pre-push for turbo monorepos', async () => {
    const profile = await fixtureProfile('monorepo-turbo');
    const diffs = await diffsOf(
      gitHooksTask,
      fixtureDir('monorepo-turbo'),
      profile
    );
    const prePush = diffs.find((d) => d.filepath.includes('pre-push'));
    expect(prePush?.after).toContain('pnpm run check:turbo');
  });
});

describe('gitHooksTask', () => {
  test('returns patch when hooks exist but prepare script is missing', async () => {
    await withProject(
      {
        ...huskyFiles,
        'package.json': {
          devDependencies: { husky: '^9.0.0' },
          name: 'hooks-test',
          scripts: {},
        },
      },
      async ({ cwd, profile }) => {
        const status = await statusOf(gitHooksTask, cwd, profile);
        expect(status).toBe('patch');
      }
    );
  });

  test('returns patch when hooks exist but dep is missing', async () => {
    await withProject(
      {
        ...huskyFiles,
        'package.json': { name: 'hooks-test', scripts: {} },
      },
      async ({ cwd, profile }) => {
        const status = await statusOf(gitHooksTask, cwd, profile);
        expect(status).toBe('patch');
      }
    );
  });
});

describe('gitHooksTask on hooks it wrote before', () => {
  test.each([
    [
      'hooks an earlier version wrote for another package manager',
      {
        '.husky/commit-msg': 'npx commitlint --edit $1\n',
        '.husky/prepare-commit-msg':
          'exec < /dev/tty && npm run cz --hook || true\n',
      },
    ],
    [
      'placeholders once their tool is installed',
      {
        '.husky/pre-commit': '# no-op: lint-staged is not installed\nexit 0\n',
        '.husky/prepare-commit-msg':
          '# no-op: no commit wizard detected\nexit 0\n',
      },
    ],
  ])('replaces %s, and no other hooks', async (_name, replaced) => {
    await withProject(
      {
        ...huskyFiles,
        ...replaced,
        'package.json': {
          devDependencies: { czg: '^1.0.0', 'lint-staged': '^17.0.0' },
          name: 'hooks-test',
        },
        'pnpm-lock.yaml': '',
      },
      async ({ cwd, profile }) => {
        const diffs = await diffsOf(gitHooksTask, cwd, profile);
        const hooks = diffs
          .map(({ filepath }) => filepath)
          .filter((filepath) => filepath.startsWith('.husky/'));
        expect(hooks.sort()).toEqual(Object.keys(replaced).sort());
      }
    );
  });

  test('keeps placeholders while their tool is missing', async () => {
    await withProject(
      {
        ...huskyFiles,
        '.husky/prepare-commit-msg':
          '# no-op: no commit wizard detected\nexit 0\n',
        'package.json': {
          devDependencies: { husky: '^9.0.0' },
          name: 'hooks-test',
          scripts: { prepare: 'husky' },
        },
      },
      async ({ cwd, profile }) => {
        expect(await statusOf(gitHooksTask, cwd, profile)).toBe('skip');
      }
    );
  });
});

describe('gitHooksTask', () => {
  test('prepare-commit-msg is no-op when czg is absent', async () => {
    await withProject(
      { 'package.json': { name: 'hooks-test', scripts: {} } },
      async ({ cwd, profile }) => {
        const diffs = await diffsOf(gitHooksTask, cwd, profile);
        const prepareCommitMsg = diffs.find((d) =>
          d.filepath.includes('prepare-commit-msg')
        );
        expect(prepareCommitMsg?.after).toContain('exit 0');
        expect(prepareCommitMsg?.after).not.toContain('cz');
      }
    );
  });
});

describe('gitHooksTask', () => {
  for (const [name, dep, command] of prepareCommitMsgCases) {
    test(name, async () => {
      await withProject(
        {
          'package.json': {
            devDependencies: { [dep]: '^1.0.0' },
            name: 'hooks-test',
            scripts: {},
          },
        },
        async ({ cwd, profile }) => {
          const diffs = await diffsOf(gitHooksTask, cwd, profile);
          const prepareCommitMsg = diffs.find((d) =>
            d.filepath.includes('prepare-commit-msg')
          );
          expect(prepareCommitMsg?.after).toContain(command);
        }
      );
    });
  }
});
