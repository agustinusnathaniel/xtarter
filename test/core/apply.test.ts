import fs from 'node:fs/promises';
import path from 'node:path';
import { makeResolved } from '@test/helpers/factories.js';
import { withProject } from '@test/helpers/project.js';
import { runWith } from '@test/helpers/run.js';
import type {
  ApplyPlan,
  ApplyResult,
  ProjectProfile,
  TaskDep,
} from '@xtarterize/core';
import {
  DepsInstallError,
  DepsInstaller,
  executePlan,
  ProcessRunner,
  planTasks,
} from '@xtarterize/core';
import { Effect, Layer } from 'effect';
import { describe, expect, vi } from 'vite-plus/test';

const mockInstall = vi.fn<
  (
    cwd: string,
    deps: ReadonlyArray<TaskDep>,
    options?: { silent?: boolean }
  ) => Effect.Effect<void, DepsInstallError>
>(() => Effect.void);

/** Real task services plus a scriptable installer stub. */
const TestApplyLayer = Layer.mergeAll(
  ProcessRunner.layer,
  Layer.succeed(DepsInstaller, { install: mockInstall })
);

function runExecute(
  cwd: string,
  plan: ApplyPlan,
  profile: ProjectProfile
): Promise<ApplyResult> {
  return runWith(TestApplyLayer, executePlan({ cwd, plan, profile }));
}

const projectFiles = { 'package.json': { name: 'test', version: '1.0.0' } };

const NEW_FILE = { after: 'hello', before: null, filepath: 'test.txt' };

describe('planTasks', () => {
  test('collects the files and dependencies of the tasks that run', () => {
    const plan = planTasks([
      makeResolved({
        deps: [{ depName: 'plan-dep', dev: true }],
        diffs: [NEW_FILE],
        id: 'mock/first',
      }),
      makeResolved({ diffs: [NEW_FILE], id: 'mock/second', status: 'patch' }),
    ]);

    expect(plan.entries.map((entry) => entry.skipped)).toEqual([false, false]);
    expect(plan.entries[0]?.diffs).toEqual([NEW_FILE]);
    expect(plan.files).toEqual(['test.txt']);
    expect(plan.dependencies).toEqual([{ depName: 'plan-dep', dev: true }]);
  });

  test('keeps skipped tasks without their diffs or dependencies', () => {
    const skipped = makeResolved({
      deps: [{ depName: 'skipped-dep', dev: true }],
      diffs: [NEW_FILE],
      status: 'skip',
    });
    const plan = planTasks([skipped]);

    expect(plan.entries[0]).toMatchObject({ diffs: [], skipped: true });
    expect(plan.files).toEqual([]);
    expect(plan.dependencies).toEqual([]);
  });

  test('skips conflicts unless includeConflicts is set', () => {
    const conflict = makeResolved({ diffs: [NEW_FILE], status: 'conflict' });

    expect(planTasks([conflict]).files).toEqual([]);
    expect(planTasks([conflict], { includeConflicts: true }).files).toEqual([
      'test.txt',
    ]);
  });
});

describe('executePlan', () => {
  test('backs up and manifests exactly the plan files', async () => {
    await withProject(projectFiles, async ({ cwd: tmpDir, profile }) => {
      await fs.writeFile(path.join(tmpDir, 'test.txt'), 'before');

      const plan = planTasks([
        makeResolved({
          apply: () =>
            Effect.promise(() =>
              fs.writeFile(path.join(tmpDir, 'test.txt'), 'after')
            ),
          diffs: [{ after: 'after', before: 'before', filepath: 'test.txt' }],
          status: 'patch',
        }),
        makeResolved({ id: 'mock/skipped', status: 'skip' }),
      ]);

      const result = await runExecute(tmpDir, plan, profile);
      expect(result.errors).toHaveLength(0);
      expect(result.applied).toBe(1);
      expect(result.skipped).toBe(1);
      expect(result.timing?.tasks.map((task) => task.checkMs)).toEqual([1, 1]);

      const manifest = JSON.parse(
        await fs.readFile(
          path.join(tmpDir, '.xtarterize/backups/last-run.json'),
          'utf-8'
        )
      );
      expect(manifest.files).toEqual(plan.files);

      const backupIndex = JSON.parse(
        await fs.readFile(
          path.join(tmpDir, '.xtarterize/backups/.index.json'),
          'utf-8'
        )
      );
      expect(backupIndex['test.txt']).toHaveLength(1);
      await expect(
        fs.readFile(path.join(tmpDir, '.gitignore'), 'utf-8')
      ).resolves.toContain('/.xtarterize/');
      await expect(
        fs.readFile(path.join(tmpDir, 'test.txt'), 'utf-8')
      ).resolves.toBe('after');
    });
  });
});

describe('executePlan', () => {
  test('reports a failed apply and continues with the remaining entries', async () => {
    await withProject(projectFiles, async ({ cwd: tmpDir, profile }) => {
      const goodApply = vi.fn(() => Effect.void);
      const plan = planTasks([
        makeResolved({
          apply: () => Effect.die(new Error('entry failure')),
          id: 'mock/plan-fail',
        }),
        makeResolved({ apply: goodApply, id: 'mock/plan-good' }),
      ]);
      const result = await runExecute(tmpDir, plan, profile);

      expect(result.applied).toBe(1);
      expect(result.errors).toEqual(['mock/plan-fail: entry failure']);
      expect(goodApply).toHaveBeenCalledTimes(1);
      // Neither task writes files, so there are no backups to ignore.
      await expect(
        fs.access(path.join(tmpDir, '.gitignore'))
      ).rejects.toThrow();
    });
  });
});

describe('executePlan', () => {
  test('reports a failed resolution and never applies it', async () => {
    await withProject(projectFiles, async ({ cwd: tmpDir, profile }) => {
      const boomApply = vi.fn(() => Effect.void);
      const plan = planTasks(
        [
          makeResolved({ id: 'mock/good' }),
          makeResolved({ apply: boomApply, error: 'boom', id: 'mock/boom' }),
        ],
        { includeConflicts: true }
      );
      const result = await runExecute(tmpDir, plan, profile);

      expect(boomApply).not.toHaveBeenCalled();
      expect(result.applied).toBe(1);
      expect(result.skipped).toBe(0);
      expect(result.errors).toEqual(['Failed to check mock/boom: boom']);
    });
  });

  test('surfaces batch install failure in ApplyResult.errors', async () => {
    await withProject(projectFiles, async ({ cwd: tmpDir, profile }) => {
      const apply = vi.fn(() => Effect.void);
      const plan = planTasks([
        makeResolved({ apply, deps: [{ depName: 'broken-dep', dev: true }] }),
      ]);
      mockInstall.mockReturnValueOnce(
        Effect.fail(new DepsInstallError({ message: 'install exploded' }))
      );

      const result = await runExecute(tmpDir, plan, profile);

      expect(
        result.errors.some(
          (error) =>
            error.includes('Failed to batch-install dependencies') &&
            error.includes('install exploded')
        )
      ).toBe(true);
      // The install failure must not stop the task from applying.
      expect(apply).toHaveBeenCalledTimes(1);
    });
  });
});
