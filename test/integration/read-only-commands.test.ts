import fs from 'node:fs/promises';
import path from 'node:path';
import { captureConsole } from '@test/helpers/console.js';
import { withProject } from '@test/helpers/project.js';
import { checkCommand } from '@xtarterize/app/commands/check.js';
import { diffCommand } from '@xtarterize/app/commands/diff.js';
import { doctorCommand } from '@xtarterize/app/commands/doctor.js';
import { initCommand } from '@xtarterize/app/commands/init.js';
import { listCommand } from '@xtarterize/app/commands/list.js';
import { queryCommand } from '@xtarterize/app/commands/query.js';
import { syncCommand } from '@xtarterize/app/commands/sync.js';
import { afterEach, describe, expect, test } from 'vite-plus/test';

async function readTree(cwd: string): Promise<Record<string, string>> {
  const entries = await fs.readdir(cwd, {
    recursive: true,
    withFileTypes: true,
  });
  const files = entries
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name));
  return Object.fromEntries(
    await Promise.all(
      files.map(async (file) => [file, await fs.readFile(file, 'utf-8')])
    )
  );
}

afterEach(() => {
  process.exitCode = 0;
});

describe('commands that only read', () => {
  test.each([
    ['check', checkCommand, {}],
    ['diff', diffCommand, {}],
    ['doctor', doctorCommand, {}],
    ['list', listCommand, {}],
    ['query', queryCommand, { query: 'typescript' }],
    ['init --dry-run', initCommand, { dryRun: true }],
    ['sync --dry-run', syncCommand, { dryRun: true }],
  ])(
    '%s leaves the project as it was',
    async (_name, command, args) => {
      const files = {
        '.gitignore': 'node_modules\n',
        'package.json': {
          devDependencies: { typescript: '^5.0.0' },
          name: 'read-only-fixture',
          type: 'module',
          version: '1.0.0',
        },
      };
      await withProject(files, async ({ cwd }) => {
        const before = await readTree(cwd);
        const { logs } = await captureConsole(() =>
          command.run?.({ args: { cwd, json: true, ...args } } as never)
        );

        expect(logs).toHaveLength(1);
        expect(await readTree(cwd)).toEqual(before);
      });
    },
    30_000
  );
});
