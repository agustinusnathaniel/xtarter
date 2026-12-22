import { makeProfile, makeTask } from '@test/helpers/factories.js';
import { run } from '@test/helpers/run.js';
import { resolveProjectTasks, resolveTasks } from '@xtarterize/core';
import { Effect } from 'effect';
import { describe, expect } from 'vite-plus/test';

const boom = makeTask({
  id: 'boom-task',
  resolve: () => Effect.die(new Error('simulated failure')),
});

describe('resolution error isolation', () => {
  test('a failed task becomes an inert conflict and the others resolve', async () => {
    const tasks = [
      makeTask({ id: 'ok-task', status: 'skip' }),
      boom,
      makeTask({ id: 'ok-task-2', status: 'patch' }),
    ];

    const resolved = await run(resolveTasks(tasks, '/tmp', makeProfile()));

    expect(resolved.map((entry) => entry.status)).toEqual([
      'skip',
      'conflict',
      'patch',
    ]);
    expect(resolved[1]).toMatchObject({
      deps: [],
      diffs: [],
      error: 'simulated failure',
    });
    expect(resolved[0].error).toBeUndefined();
  });

  test('resolveProjectTasks does not crash on a failed task', async () => {
    const result = await run(
      resolveProjectTasks('/tmp', [
        boom,
        makeTask({ id: 'ok-task', status: 'skip' }),
      ])
    );
    expect(result.tasks.map((entry) => entry.status)).toEqual([
      'conflict',
      'skip',
    ]);
  });
});
