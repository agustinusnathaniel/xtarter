import fs from 'node:fs/promises';
import path from 'node:path';
import {
  makeProfile,
  makeResolved,
  makeTask,
} from '@test/helpers/factories.js';
import type { ProjectFileMap } from '@test/helpers/project.js';
import { withProject } from '@test/helpers/project.js';
import { createScriptedPrompter } from '@test/helpers/prompter.js';
import { run, runCli } from '@test/helpers/run.js';
import { addProgram } from '@xtarterize/app/commands/add/index.js';
import { selectTasksToApply } from '@xtarterize/app/commands/add/interactive.js';
import { resolveActionableTasks } from '@xtarterize/app/commands/run-command.js';
import { openSession } from '@xtarterize/app/session.js';
import {
  formatCheckResult,
  formatListResult,
} from '@xtarterize/app/ui/json-formatter.js';
import { reportSessionOutcome } from '@xtarterize/app/ui/reporter.js';
import { buildGroupedOptions } from '@xtarterize/app/ui/select-menu.js';
import { defaultSelectedIds } from '@xtarterize/app/utils/display.js';
import { listBackups, readRunManifest } from '@xtarterize/core';
import { Effect } from 'effect';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  test,
  vi,
} from 'vite-plus/test';

const { mockGetAllTasks } = vi.hoisted(() => ({
  mockGetAllTasks: vi.fn(),
}));

const coreMocks = vi.hoisted(() => ({
  ensureXtarterizeGitignore: vi.fn(),
  executePlan: vi.fn(),
  planTasks: vi.fn(),
  runPreflight: vi.fn(),
}));

// Wrap the core entry points the session owns so the lifecycle order and the
// one-pass-per-open policy are observable without changing their behavior.
// App sources resolve the workspace package through apps/xtarterize/node_modules
// to the built entry, so the mock must target that resolved id (the root
// tsconfig path mapping only covers root-level test imports).
vi.mock('/packages/core/dist/index.mjs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@xtarterize/core')>();
  coreMocks.ensureXtarterizeGitignore.mockImplementation(
    actual.ensureXtarterizeGitignore
  );
  coreMocks.executePlan.mockImplementation(actual.executePlan);
  coreMocks.planTasks.mockImplementation(actual.planTasks);
  coreMocks.runPreflight.mockImplementation(actual.runPreflight);
  return {
    ...actual,
    ensureXtarterizeGitignore: coreMocks.ensureXtarterizeGitignore,
    executePlan: coreMocks.executePlan,
    planTasks: coreMocks.planTasks,
    runPreflight: coreMocks.runPreflight,
  };
});

// Only the outcome sink is mocked; preflight failures still render for real.
vi.mock('@xtarterize/app/ui/reporter.js', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@xtarterize/app/ui/reporter.js')>();
  return { ...actual, reportSessionOutcome: vi.fn() };
});

// Task discovery mock: defaults to real tasks; individual tests override once.
vi.mock('/packages/tasks/dist/index.mjs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@xtarterize/tasks')>();
  mockGetAllTasks.mockImplementation(actual.getAllTasks);
  return { ...actual, getAllTasks: mockGetAllTasks };
});

const PANEL = 'ts/strict';

const PROJECT_FILES: ProjectFileMap = {
  'package.json': {
    dependencies: { react: '^18.2.0' },
    devDependencies: { typescript: '^5.0.0', vite: '^5.0.0' },
    name: 'session-test-fixture',
    type: 'module',
    version: '1.0.0',
  },
};

/** `add` only prompts interactively when the process does not look like CI. */
function setCi(value: string | undefined): void {
  if (value === undefined) {
    delete process.env.CI;
  } else {
    process.env.CI = value;
  }
}

const recordedOutcomes = () =>
  vi.mocked(reportSessionOutcome).mock.calls.map(([outcome]) => outcome);

// `process.exitCode` starts undefined in a fresh worker, so initialize it
// before each test instead of relying on a previous test's cleanup. The
// success-path assertions then prove the command leaves it at 0 rather than
// inheriting an unrelated value.
beforeEach(() => {
  process.exitCode = 0;
});

afterEach(() => {
  vi.clearAllMocks();
  process.exitCode = 0;
});

describe('command session', () => {
  test('runs open, plan, execute, and report in lifecycle order', async () => {
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      const session = await run(openSession({ cwd, quiet: true }));
      expect(session).not.toBeNull();
      if (!session) {
        return;
      }

      const task = session.tasks.find((entry) => entry.task.id === PANEL);
      expect(task).toBeDefined();
      if (!task) {
        return;
      }

      const outcome = await run(session.apply([task.task]));
      session.reportOutcome(outcome);

      expect(coreMocks.planTasks).toHaveBeenCalledTimes(1);
      expect(coreMocks.executePlan).toHaveBeenCalledTimes(1);
      expect(reportSessionOutcome).toHaveBeenCalledTimes(1);

      const order = [
        coreMocks.ensureXtarterizeGitignore.mock.invocationCallOrder[0],
        coreMocks.runPreflight.mock.invocationCallOrder[0],
        coreMocks.planTasks.mock.invocationCallOrder[0],
        coreMocks.executePlan.mock.invocationCallOrder[0],
        vi.mocked(reportSessionOutcome).mock.invocationCallOrder[0],
      ];
      expect(order).toEqual([...order].sort((a, b) => a - b));
    });
  });

  test('runs one gitignore and one preflight pass per open', async () => {
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      const session = await run(openSession({ cwd, quiet: true }));
      expect(session).not.toBeNull();
      expect(coreMocks.ensureXtarterizeGitignore).toHaveBeenCalledTimes(1);
      expect(coreMocks.runPreflight).toHaveBeenCalledTimes(1);

      if (session) {
        const task = session.tasks.find((entry) => entry.task.id === PANEL);
        if (task) {
          await run(session.apply([task.task]));
        }
      }
      // Plan and execute must not repeat open's side effects.
      expect(coreMocks.ensureXtarterizeGitignore).toHaveBeenCalledTimes(1);
      expect(coreMocks.runPreflight).toHaveBeenCalledTimes(1);

      await run(openSession({ cwd, quiet: true }));
      expect(coreMocks.ensureXtarterizeGitignore).toHaveBeenCalledTimes(2);
      expect(coreMocks.runPreflight).toHaveBeenCalledTimes(2);
    });
  });
});

describe('command session', () => {
  test('reports cancellation as an outcome with no writes', async () => {
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      const previousCi = process.env.CI;
      setCi('false');
      const prompter = createScriptedPrompter({ groupMultiselects: [null] });
      try {
        await runCli(addProgram({ cwd }), prompter);

        const outcomes = recordedOutcomes();
        expect(outcomes).toHaveLength(1);
        expect(outcomes[0]?.kind).toBe('cancelled');
        expect(outcomes[0]?.ok).toBe(true);
        expect(coreMocks.executePlan).not.toHaveBeenCalled();
        expect(await readRunManifest(cwd)).toBeNull();
        await expect(
          fs.access(path.join(cwd, 'tsconfig.json'))
        ).rejects.toThrow();
        expect(process.exitCode).toBe(0);
      } finally {
        setCi(previousCi);
      }
    });
  });
});

describe('command session', () => {
  test('runs a scripted interactive add as one plan with one manifest', async () => {
    await withProject(PROJECT_FILES, async ({ cwd, readJson }) => {
      const previousCi = process.env.CI;
      setCi('false');
      const prompter = createScriptedPrompter({
        confirms: [true],
        groupMultiselects: [[PANEL]],
      });
      try {
        await runCli(addProgram({ cwd }), prompter);

        expect(coreMocks.executePlan).toHaveBeenCalledTimes(1);

        const manifest = await readRunManifest(cwd);
        expect(manifest).not.toBeNull();
        expect(manifest?.files).toContain('tsconfig.json');

        const tsconfig = await readJson<{
          compilerOptions?: { noUnusedLocals?: boolean; strict?: boolean };
        }>('tsconfig.json');
        expect(tsconfig.compilerOptions?.strict).toBe(true);
        expect(tsconfig.compilerOptions?.noUnusedLocals).toBe(true);
        expect(process.exitCode).toBe(0);
      } finally {
        setCi(previousCi);
      }
    });
  });
});

const good = makeResolved({ id: 'mock/good', status: 'patch' });
const boom = makeResolved({ error: 'check boom', id: 'mock/boom' });

describe('failed resolution selection', () => {
  test('selectTasksToApply leaves it out of --all', async () => {
    const session = {
      failedTasks: [boom],
      runtime: { quiet: true },
      tasks: [good, boom],
    } as never;
    for (const includeConflicts of [false, true]) {
      const selected = await run(
        selectTasksToApply({
          allFlag: true,
          includeConflicts,
          jsonMode: true,
          session,
        })
      );
      expect(selected).toEqual([good]);
    }
  });

  test('resolveActionableTasks returns it apart', () => {
    expect(
      resolveActionableTasks([good, boom], {
        actionableStatuses: ['patch', 'conflict'],
      })
    ).toEqual({ actionable: [good], failed: [boom] });
  });
});

describe('failed resolution display', () => {
  test('picker renders check failed hint and stays unselected', () => {
    const labels = Object.values(buildGroupedOptions([good, boom]))
      .flat()
      .map((entry) => entry.label);
    const boomLabel = labels.find((label) => label.includes('mock/boom'));
    expect(boomLabel).toContain('check failed');
    expect(boomLabel).not.toContain('conflict');
    expect(defaultSelectedIds([good, boom])).toEqual(['mock/good']);
  });

  test('list and check JSON keep conflict status with additive checkError', () => {
    const profile = makeProfile();
    for (const json of [
      formatListResult({ profile, tasks: [boom] }),
      formatCheckResult({ diagnostics: [], tasks: [boom] }),
    ]) {
      expect(JSON.parse(json).tasks[0]).toMatchObject({
        checkError: 'check boom',
        id: 'mock/boom',
        status: 'conflict',
      });
    }
  });
});

describe('command session', () => {
  test('dryRun reports failures and skips without reading the project again', async () => {
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      const resolve = vi.fn(() => Effect.die(new Error('check boom')));
      mockGetAllTasks.mockImplementationOnce(() => [
        makeTask({ id: 'mock/skipped', status: 'skip' }),
        makeTask({ id: 'mock/boom', resolve }),
      ]);
      const session = await run(openSession({ cwd, quiet: true }));
      const outcome = session?.dryRun(session.tasks);

      expect(resolve).toHaveBeenCalledTimes(1);
      expect(outcome).toMatchObject({
        dryRunFailures: 1,
        errors: ['Failed to check mock/boom: check boom'],
        ok: false,
        skipped: 1,
      });
    });
  });

  test('apply backs up files that changed after the session opened', async () => {
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      const session = await run(openSession({ cwd, quiet: true }));
      const strict = session?.tasks.find((entry) => entry.task.id === PANEL);
      if (!(session && strict)) {
        throw new Error(`${PANEL} did not resolve`);
      }
      const tsconfig = path.join(cwd, 'tsconfig.json');
      await fs.writeFile(tsconfig, '{"compilerOptions":{"target":"es2020"}}');

      await run(session.apply([strict.task]));

      const [backup] = await listBackups(cwd, 'tsconfig.json');
      expect(await fs.readFile(backup.backupPath, 'utf-8')).toContain('es2020');
      expect(await fs.readFile(tsconfig, 'utf-8')).toContain('"strict"');
    });
  });
});

describe('add <taskId>', () => {
  test('applies a task that its monorepo scope keeps out of bulk runs', async () => {
    await withProject(
      {
        ...PROJECT_FILES,
        'pnpm-workspace.yaml': 'packages:\n  - packages/*\n',
      },
      async ({ cwd }) => {
        const apply = vi.fn(() => Effect.void);
        mockGetAllTasks.mockImplementationOnce(() => [
          makeTask({ apply, id: 'mock/package', scope: 'package' }),
        ]);

        await runCli(addProgram({ cwd, quiet: true, taskId: 'mock/package' }));

        expect(apply).toHaveBeenCalledTimes(1);
        expect(recordedOutcomes()[0]).toMatchObject({
          applied: 1,
          ok: true,
          taskStatus: 'new',
        });
      }
    );
  });
});

describe('failed resolution bulk apply', () => {
  test('add --all applies healthy tasks and reports the check failure', async () => {
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      let boomApplied = false;
      mockGetAllTasks.mockImplementationOnce(
        () =>
          [
            makeTask({
              apply: () =>
                Effect.promise(() =>
                  fs.writeFile(path.join(cwd, 'good.txt'), 'good')
                ),
              diffs: [{ after: 'good', before: null, filepath: 'good.txt' }],
              id: 'mock/good',
              label: 'Good',
              status: 'patch',
            }),
            makeTask({
              apply: () =>
                Effect.sync(() => {
                  boomApplied = true;
                }),
              id: 'mock/boom',
              label: 'Boom',
              resolve: () => Effect.die(new Error('check boom')),
            }),
          ] as never
      );
      await runCli(
        addProgram({
          all: true,
          cwd,
          includeConflicts: true,
          quiet: true,
        } as never)
      );
      const outcomes = recordedOutcomes();
      expect(boomApplied).toBe(false);
      await expect(
        fs.access(path.join(cwd, 'good.txt'))
      ).resolves.toBeUndefined();
      expect(
        outcomes.some(
          (outcome) =>
            !outcome.ok &&
            outcome.errors.some((error) => error.includes('mock/boom'))
        )
      ).toBe(true);
    });
  });
});
