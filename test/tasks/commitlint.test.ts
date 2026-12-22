import { commitlintTask } from '@tasks/release/commitlint.js';
import { withProject } from '@test/helpers/project.js';
import { run } from '@test/helpers/run.js';
import { describe, expect, test } from 'vite-plus/test';

const EXTENDS = "extends: ['@commitlint/config-conventional']";
const BASE = ['@commitlint/cli', '@commitlint/config-conventional'];

describe('commitlintTask', () => {
  test.each([
    [
      'commitlint.config.ts',
      `import type { UserConfig } from '@commitlint/types';\nexport default { ${EXTENDS} } satisfies UserConfig;\n`,
      [...BASE, '@commitlint/types'],
    ],
    ['commitlint.config.js', `export default { ${EXTENDS} };\n`, BASE],
  ])(
    'installs what an existing %s uses, without changing it',
    async (filename, config, expected) => {
      await withProject(
        { [filename]: config, 'package.json': { name: 'p' } },
        async ({ cwd, profile }) => {
          const { deps, diffs, status } = await run(
            commitlintTask.resolve(cwd, profile)
          );
          expect(status).toBe('patch');
          expect(diffs).toEqual([]);
          expect(deps.map(({ depName }) => depName)).toEqual(expected);
        }
      );
    }
  );
});
