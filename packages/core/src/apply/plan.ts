import type { TaskDep } from '@/_base.js';
import type { ResolvedTask } from '@/resolve.js';

export interface ApplyPlanEntry extends ResolvedTask {
  /** Left out of the run: already conformant, or a conflict not opted into. */
  skipped: boolean;
}

export interface ApplyPlan {
  dependencies: Array<TaskDep>;
  entries: Array<ApplyPlanEntry>;
  /** Files the run writes, backed up before the first write. */
  files: Array<string>;
}

/** Whether `executePlan` applies the entry. Failed resolutions never run. */
export function isRunnable(entry: ApplyPlanEntry): boolean {
  return !entry.skipped && entry.error === undefined;
}

/** Decide what a run does with resolved tasks, without touching the project. */
export function planTasks(
  tasks: Array<ResolvedTask>,
  options: { includeConflicts?: boolean } = {}
): ApplyPlan {
  const entries = tasks.map((resolved): ApplyPlanEntry => {
    const skipped =
      resolved.error === undefined &&
      (resolved.status === 'skip' ||
        (resolved.status === 'conflict' && !options.includeConflicts));
    return skipped
      ? { ...resolved, deps: [], diffs: [], skipped }
      : { ...resolved, skipped };
  });
  const files = entries.flatMap((entry) =>
    entry.diffs.map((diff) => diff.filepath)
  );
  return {
    dependencies: entries.flatMap((entry) => entry.deps),
    entries,
    files: [...new Set(files)],
  };
}
