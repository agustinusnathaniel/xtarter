import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs/promises';
import path from 'node:path';
import { text } from 'node:stream/consumers';
import { fileURLToPath } from 'node:url';
import { withProject } from '@test/helpers/project.js';
import { withTempDir } from '@test/helpers/temp.js';
import { describe, expect, test } from 'vite-plus/test';

const XTARTERIZE = fileURLToPath(
  new URL('../../apps/xtarterize/dist/index.mjs', import.meta.url)
);
const CREATE_APP = fileURLToPath(
  new URL('../../apps/create-xtarter-app/dist/cli.mjs', import.meta.url)
);
const NO_ANSWER = 'No answer was given, so nothing was done.';
const PROJECT_FILES = {
  'package.json': {
    devDependencies: { typescript: '^5.0.0' },
    name: 'unanswered-fixture',
    type: 'module',
    version: '1.0.0',
  },
  'tsconfig.json': '{}',
};

/** Run a built CLI outside CI with `input` piped in and then closed. */
async function run(
  entry: string,
  args: Array<string>,
  { cwd, input = '' }: { cwd: string; input?: string }
) {
  // Undefined entries are omitted from the spawned environment. The logger
  // prints nothing when NODE_ENV is `test`.
  const running = spawn(process.execPath, [entry, ...args], {
    cwd,
    env: { ...process.env, CI: undefined, NODE_ENV: undefined, NO_COLOR: '1' },
    stdio: 'pipe',
  });
  running.stdin.end(input);
  const [stdout, stderr, [code]] = await Promise.all([
    text(running.stdout),
    text(running.stderr),
    once(running, 'close'),
  ]);
  return { code, output: stdout + stderr };
}

const readTsconfig = (cwd: string) =>
  fs.readFile(path.join(cwd, 'tsconfig.json'), 'utf-8');

describe('a prompt that gets no answer', () => {
  test.each([[['init']], [['sync']], [['add']], [['add', 'ts/strict']]])(
    'xtarterize %j fails and changes nothing',
    async (args) => {
      await withProject(PROJECT_FILES, async ({ cwd }) => {
        const before = await fs.readdir(cwd);
        const { code, output } = await run(XTARTERIZE, args, { cwd });

        expect(output).toContain(NO_ANSWER);
        expect(code).toBe(1);
        expect(await fs.readdir(cwd)).toEqual(before);
        expect(await readTsconfig(cwd)).toBe('{}');
      });
    },
    30_000
  );

  test('xtarterize undo and restore fail and change nothing', async () => {
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      const add = ['add', 'ts/strict', '--quiet'];
      await run(XTARTERIZE, add, { cwd });
      await fs.writeFile(path.join(cwd, 'tsconfig.json'), '{ }');
      await run(XTARTERIZE, add, { cwd });
      const applied = await readTsconfig(cwd);

      for (const args of [['undo'], ['restore', 'tsconfig.json']]) {
        const { code, output } = await run(XTARTERIZE, args, { cwd });

        expect(output).toContain(NO_ANSWER);
        expect(code).toBe(1);
      }
      expect(await readTsconfig(cwd)).toBe(applied);
    });
  }, 30_000);

  test.each([
    [[]],
    [['app']],
    [['app', '--template', 'next-chakra', '--pm', 'pnpm', '--clean']],
    [['preview']],
  ])(
    'create-xtarter-app %j fails and creates nothing',
    async (args) => {
      await withTempDir('unanswered-', async (cwd) => {
        const { code, output } = await run(CREATE_APP, args, { cwd });

        expect(output).toContain(NO_ANSWER);
        expect(code).toBe(1);
        expect(await fs.readdir(cwd)).toEqual([]);
      });
    },
    30_000
  );

  test('fails when only the first of two is answered', async () => {
    await withTempDir('unanswered-', async (cwd) => {
      const { code, output } = await run(CREATE_APP, [], {
        cwd,
        input: 'app\r',
      });

      expect(output).toContain('Which template would you like to use?');
      expect(output).toContain(NO_ANSWER);
      expect(code).toBe(1);
      expect(await fs.readdir(cwd)).toEqual([]);
    });
  }, 30_000);
});

describe('a prompt answered through a pipe', () => {
  test('applies the change', async () => {
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      const { code } = await run(XTARTERIZE, ['add', 'ts/strict'], {
        cwd,
        input: '\r',
      });

      expect(code).toBe(0);
      expect(await readTsconfig(cwd)).toContain('"strict": true');
    });
  }, 30_000);
});
