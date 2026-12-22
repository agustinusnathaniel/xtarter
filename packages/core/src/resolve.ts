import { Cause, Effect, Exit, Option, Result } from 'effect';

import type { Task, TaskResolution, TaskServices } from '@/_base.js';
import type { ProjectProfile } from '@/detect.js';
import { detectProject } from '@/detect.js';
import { TaskError } from '@/errors.js';
import { toTaskEffect } from '@/task-effect.js';
import type { ResolveTiming } from '@/timing.js';
import { describeCause } from '@/utils/errors.js';
import { logWarn } from '@/utils/logger.js';

const TASK_CONCURRENCY = 8;

/** A task together with its resolution. */
export interface ResolvedTask extends TaskResolution {
  /**
   * Why `resolve` failed. The status is then `conflict` with no diffs or
   * dependencies, and the task is reported but never applied.
   */
  error?: string;
  resolveMs: number;
  task: Task;
}

/** The one rendering of a failed resolution, shared by logs and JSON errors. */
export function resolveFailureMessage(failed: {
  error?: string;
  task: Pick<Task, 'id'>;
}): string {
  return `Failed to check ${failed.task.id}: ${failed.error}`;
}

/** Keep the tasks whose condition and monorepo scope match the project. */
export function selectApplicableTasks(
  profile: ProjectProfile,
  allTasks: Array<Task>
): Array<Task> {
  return allTasks.filter((task) => {
    if (!task.applicable(profile)) {
      return false;
    }

    if (profile.monorepo) {
      const scope = task.scope ?? 'both';
      if (profile.workspaceRoot && scope === 'package') {
        return false;
      }
      if (!profile.workspaceRoot && scope === 'root') {
        return false;
      }
    }

    return true;
  });
}

export function failureDetail(cause: Cause.Cause<unknown>): string {
  const error = Cause.findErrorOption(cause);
  if (Option.isSome(error)) {
    return describeCause(error.value);
  }
  const defect = Cause.findDefect(cause);
  if (Result.isSuccess(defect)) {
    return describeCause(defect.success);
  }
  return Cause.pretty(cause);
}

function resolveTask(
  task: Task,
  cwd: string,
  profile: ProjectProfile
): Effect.Effect<ResolvedTask, never, TaskServices> {
  return Effect.gen(function* () {
    const start = performance.now();
    const exit = yield* Effect.exit(
      toTaskEffect(task.id, () => task.resolve(cwd, profile))
    );
    const resolveMs = performance.now() - start;
    if (Exit.isSuccess(exit)) {
      return { ...exit.value, resolveMs, task };
    }
    if (Cause.hasInterruptsOnly(exit.cause)) {
      return yield* Effect.interrupt;
    }
    const failed: ResolvedTask = {
      deps: [],
      diffs: [],
      error: failureDetail(exit.cause),
      resolveMs,
      status: 'conflict',
      task,
    };
    yield* Effect.sync(() => logWarn(resolveFailureMessage(failed)));
    return failed;
  });
}

/** Resolve tasks in order; one failure never stops the others. */
export function resolveTasks(
  tasks: Array<Task>,
  cwd: string,
  profile: ProjectProfile
): Effect.Effect<Array<ResolvedTask>, never, TaskServices> {
  return Effect.forEach(tasks, (task) => resolveTask(task, cwd, profile), {
    concurrency: TASK_CONCURRENCY,
  });
}

/** Detect the project, then resolve every task that applies to it. */
export function resolveProjectTasks(
  cwd: string,
  allTasks: Array<Task>
): Effect.Effect<
  {
    profile: ProjectProfile;
    tasks: Array<ResolvedTask>;
    timing: ResolveTiming;
  },
  TaskError,
  TaskServices
> {
  return Effect.gen(function* () {
    const detectionStart = performance.now();
    const profile = yield* Effect.tryPromise({
      catch: (cause) =>
        new TaskError({
          cause,
          message: describeCause(cause),
          taskId: 'project-detection',
        }),
      try: () => detectProject(cwd),
    });
    const detectionMs = performance.now() - detectionStart;

    const resolutionStart = performance.now();
    const tasks = yield* resolveTasks(
      selectApplicableTasks(profile, allTasks),
      cwd,
      profile
    );
    const resolutionMs = performance.now() - resolutionStart;
    const resolutionSumMs = tasks.reduce((sum, t) => sum + t.resolveMs, 0);

    return {
      profile,
      tasks,
      timing: { detectionMs, resolutionMs, resolutionSumMs },
    };
  });
}
