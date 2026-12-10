import fs from 'node:fs/promises';
import path from 'node:path';
import { makeProfile, makeTask } from '@test/helpers/factories.js';
import type { ProjectFileMap } from '@test/helpers/project.js';
import { withProject } from '@test/helpers/project.js';
import { createScriptedPrompter } from '@test/helpers/prompter.js';
import { run, runCli } from '@test/helpers/run.js';
import { addProgram } from '@xtarterize/app/commands/add/index.js';
import { selectTasksToApply } from '@xtarterize/app/commands/add/interactive.js';
import { resolveActionableTasks } from '@xtarterize/app/commands/run-command.js';
import { buildDryRunOutcome, openSession } from '@xtarterize/app/session.js';
import {
  formatCheckResult,
  formatListResult,
} from '@xtarterize/app/ui/json-formatter.js';
import { reportSessionOutcome } from '@xtarterize/app/ui/reporter.js';
import { buildGroupedOptions } from '@xtarterize/app/ui/select-menu.js';
import { defaultSelectedIds } from '@xtarterize/app/utils/display.js';
import type { ApplyPlan, ResolveTiming } from '@xtarterize/core';
import { readRunManifest } from '@xtarterize/core';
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

      const task = session.tasks.find((entry) => entry.id === PANEL);
      expect(task).toBeDefined();
      if (!task) {
        return;
      }

      const outcome = await run(session.apply([task]));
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
        const task = session.tasks.find((entry) => entry.id === PANEL);
        if (task) {
          await run(session.apply([task]));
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

describe('buildDryRunOutcome', () => {
  test('reports check-failed entries as failures with ok:false and real skipped count', () => {
    const skippedTask = makeTask({
      id: 'mock/skipped',
      label: 'Mock Skipped',
    });
    const boomTask = makeTask({ id: 'mock/boom', label: 'Mock Boom' });
    const plan: ApplyPlan = {
      dependencies: [],
      entries: [
        {
          checkMs: 1,
          diffs: [],
          dryRunMs: 0,
          skipped: true,
          status: 'skip',
          task: skippedTask,
        },
        {
          checkError: 'check boom',
          checkMs: 2,
          diffs: [],
          dryRunMs: 0,
          skipped: false,
          status: 'conflict',
          task: boomTask,
        },
      ],
      files: [],
    };
    const timing: ResolveTiming = {
      detectionMs: 0,
      resolutionMs: 0,
      resolutionSumMs: 0,
    };

    const outcome = buildDryRunOutcome(plan, timing);

    expect(outcome.ok).toBe(false);
    expect(outcome.dryRunFailures).toBe(1);
    expect(outcome.skipped).toBe(1);
    expect(
      outcome.errors.some(
        (error) => error.includes('mock/boom') && error.includes('check boom')
      )
    ).toBe(true);
  });
});

describe('check-threw bulk selection', () => {
  test('selectTasksToApply excludes check-threw from --all', async () => {
    const good = makeTask({ id: 'mock/good', label: 'Good' });
    const boom = makeTask({ id: 'mock/boom', label: 'Boom' });
    const session = {
      checkErrorMessages: ['Failed to check mock/boom: check boom'],
      checkErrors: new Map([['mock/boom', 'check boom']]),
      reportOutcome: () => undefined,
      runtime: { quiet: true },
      statuses: new Map([
        ['mock/good', 'patch'],
        ['mock/boom', 'conflict'],
      ]),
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
      expect(selected?.map((entry) => entry.task.id)).toEqual(['mock/good']);
    }
  });

  test('resolveActionableTasks excludes check-threw separately', () => {
    const good = makeTask({ id: 'mock/good', label: 'Good' });
    const boom = makeTask({ id: 'mock/boom', label: 'Boom' });
    const { actionable, excludedCheckFailed } = resolveActionableTasks(
      [good, boom],
      new Map([
        ['mock/good', 'patch'],
        ['mock/boom', 'conflict'],
      ]),
      {
        actionableStatuses: ['patch', 'conflict'],
        checkErrors: new Map([['mock/boom', 'check boom']]),
      }
    );
    expect(actionable.map((task) => task.id)).toEqual(['mock/good']);
    expect(excludedCheckFailed.map((task) => task.id)).toEqual(['mock/boom']);
  });
});

describe('check-threw display', () => {
  test('picker renders check failed hint and stays unselected', () => {
    const entries = [
      {
        status: 'patch' as const,
        task: makeTask({ id: 'mock/good', label: 'Good' }),
      },
      {
        status: 'conflict' as const,
        task: makeTask({ id: 'mock/boom', label: 'Boom' }),
      },
    ];
    const labels = Object.values(
      buildGroupedOptions(entries, new Map([['mock/boom', 'check boom']]))
    )
      .flat()
      .map((entry) => entry.label);
    const boomLabel = labels.find((label) => label.includes('mock/boom'));
    expect(boomLabel).toContain('check failed');
    expect(boomLabel).not.toContain('conflict');
    expect(defaultSelectedIds(entries)).toEqual(['mock/good']);
  });

  test('list JSON keeps conflict status with additive checkError', () => {
    const tasks = [makeTask({ group: 'test', id: 'mock/boom', label: 'Boom' })];
    const parsed = JSON.parse(
      formatListResult({
        checkErrors: new Map([['mock/boom', 'check boom']]),
        profile: makeProfile(),
        statuses: new Map([['mock/boom', 'conflict']]),
        tasks,
      })
    ) as { tasks: Array<{ checkError?: string; id: string; status: string }> };
    expect(parsed.tasks[0]).toMatchObject({
      checkError: 'check boom',
      id: 'mock/boom',
      status: 'conflict',
    });
  });

  test('check JSON keeps conflict status with additive checkError', () => {
    const tasks = [makeTask({ group: 'test', id: 'mock/boom', label: 'Boom' })];
    const parsed = JSON.parse(
      formatCheckResult({
        checkErrors: new Map([['mock/boom', 'check boom']]),
        diagnostics: [],
        statuses: new Map([['mock/boom', 'conflict']]),
        tasks,
      })
    ) as { tasks: Array<{ checkError?: string; id: string; status: string }> };
    expect(parsed.tasks[0]).toMatchObject({
      checkError: 'check boom',
      id: 'mock/boom',
      status: 'conflict',
    });
  });
});

describe('check-threw bulk apply', () => {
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
              check: 'patch',
              dryRun: () =>
                Effect.succeed([
                  { after: 'good', before: null, filepath: 'good.txt' },
                ]),
              id: 'mock/good',
              label: 'Good',
            }),
            makeTask({
              apply: () =>
                Effect.sync(() => {
                  boomApplied = true;
                }),
              check: () => Effect.die(new Error('check boom')),
              dryRun: () => Effect.succeed([]),
              id: 'mock/boom',
              label: 'Boom',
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
