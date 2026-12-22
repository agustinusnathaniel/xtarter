import fs from 'node:fs/promises';
import path from 'node:path';
import { captureConsole } from '@test/helpers/console.js';
import { withTempDir } from '@test/helpers/temp.js';
import { queryCommand } from '@xtarterize/app/commands/query.js';
import { restoreProgram } from '@xtarterize/app/commands/restore.js';
import { abortCliProgram, runCliProgram } from '@xtarterize/app/runtime.js';
import { Effect } from 'effect';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  test,
  vi,
} from 'vite-plus/test';

const coreMocks = vi.hoisted(() => ({
  listBackups: vi.fn(),
  logError: vi.fn(),
  resolveTasks: vi.fn(),
}));

// runtime.ts and command sources resolve @xtarterize/core through
// apps/xtarterize/node_modules to the built entry, so the mock targets that
// resolved module id.
vi.mock('/packages/core/dist/index.mjs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@xtarterize/core')>();
  return {
    ...actual,
    listBackups: coreMocks.listBackups,
    logError: coreMocks.logError,
    resolveTasks: coreMocks.resolveTasks,
  };
});

async function setupMinimalProject(dir: string): Promise<void> {
  await fs.mkdir(path.join(dir, '.git'), { recursive: true });
  await fs.writeFile(
    path.join(dir, 'package.json'),
    JSON.stringify({
      dependencies: { react: '^18.2.0' },
      devDependencies: { typescript: '^5.0.0', vite: '^5.0.0' },
      name: 'runtime-test-fixture',
      type: 'module',
      version: '1.0.0',
    })
  );
}

let savedExitCode: typeof process.exitCode;

beforeEach(() => {
  savedExitCode = process.exitCode;
  process.exitCode = 0;
  coreMocks.logError.mockClear();
});

afterEach(() => {
  process.exitCode = savedExitCode;
});

describe('runCliProgram contract', () => {
  test('aborting a long-running program resolves undefined with exit code 0', async () => {
    const controller = new AbortController();
    let markStarted: (() => void) | undefined;
    const started = new Promise<void>((resolve) => {
      markStarted = resolve;
    });

    const running = runCliProgram(
      Effect.flatMap(
        Effect.sync(() => markStarted?.()),
        () => Effect.never
      ),
      { signal: controller.signal }
    );
    await started;
    controller.abort();

    await expect(running).resolves.toBeUndefined();
    expect(process.exitCode).toBe(0);
    expect(coreMocks.logError).not.toHaveBeenCalled();
  });

  test('a failing program resolves undefined, sets exit code 1, and renders once', async () => {
    const running = runCliProgram(Effect.fail(new Error('boom')));

    await expect(running).resolves.toBeUndefined();
    expect(process.exitCode).toBe(1);
    expect(coreMocks.logError).toHaveBeenCalledTimes(1);
    expect(coreMocks.logError).toHaveBeenCalledWith('boom');
  });

  test('a failing program in JSON mode emits one machine-readable object on stdout', async () => {
    // Catches the runtime-failure hole: a command that threw under
    // --format json left stdout with no JSON object for automation to parse.
    const { logs } = await captureConsole(async () => {
      await runCliProgram(Effect.fail(new Error('boom')), { format: 'json' });
    });

    expect(process.exitCode).toBe(1);
    // The detailed failure still goes to stderr via logError.
    expect(coreMocks.logError).toHaveBeenCalledTimes(1);
    expect(coreMocks.logError).toHaveBeenCalledWith('boom');
    expect(logs).toHaveLength(1);
    const parsed = JSON.parse(logs[0]) as {
      error: string;
      errors: Array<string>;
      ok: boolean;
    };
    expect(parsed.ok).toBe(false);
    expect(parsed.error).toBe('boom');
    expect(parsed.errors).toEqual(['boom']);
  });

  test('a succeeding program in JSON mode prints no failure payload', async () => {
    const { logs } = await captureConsole(async () => {
      await expect(
        runCliProgram(Effect.succeed(42), { format: 'json' })
      ).resolves.toBe(42);
    });

    expect(process.exitCode).toBe(0);
    expect(coreMocks.logError).not.toHaveBeenCalled();
    expect(logs).toHaveLength(0);
  });
});

describe('restore interruption', () => {
  test('--json prints only the cancelled line when a read finishes late', async () => {
    // A promise keeps running after the interrupt, so reporting from inside
    // it printed a second JSON line and changed the exit code.
    await withTempDir('xtarterize-runtime-', async (cwd) => {
      await setupMinimalProject(cwd);
      const backups = Promise.withResolvers<Array<never>>();
      coreMocks.listBackups.mockReturnValue(backups.promise);
      const controller = new AbortController();

      const { logs } = await captureConsole(async () => {
        const running = runCliProgram(
          restoreProgram({ cwd, filepath: 'a.json', json: true }),
          { format: 'json', signal: controller.signal }
        );
        await vi.waitFor(() => {
          expect(coreMocks.listBackups).toHaveBeenCalledTimes(1);
        });
        controller.abort();
        await running;
        backups.resolve([]);
        await new Promise((resolve) => setImmediate(resolve));
      });

      expect(logs).toHaveLength(1);
      expect(JSON.parse(logs[0])).toMatchObject({ cancelled: true });
      expect(process.exitCode).toBe(0);
    });
  });
});

// Declared last on purpose: abortCliProgram() permanently aborts the shared
// controller, so any test that relies on the default signal must run before.
describe('query interruption', () => {
  test('interrupting extra status resolution returns instead of crashing', async () => {
    await withTempDir('xtarterize-runtime-', async (cwd) => {
      await setupMinimalProject(cwd);
      coreMocks.resolveTasks.mockReturnValue(Effect.never);
      const running = queryCommand.run?.({
        args: { cwd, json: true, query: 'oxlint' },
      } as never);

      await vi.waitFor(
        () => {
          expect(coreMocks.resolveTasks).toHaveBeenCalledTimes(1);
        },
        { timeout: 15_000 }
      );

      abortCliProgram();
      await expect(running).resolves.toBeUndefined();
      expect(process.exitCode).toBe(0);
      expect(coreMocks.logError).not.toHaveBeenCalled();
    });
  }, 30_000);
});
