import type { ResolvedTask, Task } from '@xtarterize/core';
import { logWarn, resolveFailureMessage } from '@xtarterize/core';
import { Effect } from 'effect';

import type { RunCommandArgs } from '@/commands/run-command.js';
import type { CliError, CliServices } from '@/runtime.js';
import type { CommandSession } from '@/session.js';
import { displayDiffs } from '@/ui/diff-display.js';
import { mergeFileDiffs } from '@/ui/merge-file-diffs.js';
import { reportCancelled } from '@/ui/output.js';
import { Prompter } from '@/ui/prompter.js';
import { selectTasksGrouped } from '@/ui/select-menu.js';
import { refineTaskChoices } from '@/ui/task-choices.js';
import { isActionableStatus } from '@/utils/display.js';

/** Preview and confirm each picked task, or `null` when the user cancels. */
function confirmSelected(
  session: CommandSession,
  selected: Array<ResolvedTask>,
  includeConflicts: boolean
): Effect.Effect<Array<Task> | null, CliError, CliServices> {
  return Effect.gen(function* () {
    const prompter = yield* Prompter;
    const confirmed: Array<Task> = [];
    for (const entry of selected) {
      // A failed task cannot apply; the outcome reports its error.
      if (entry.error !== undefined) {
        continue;
      }
      const { entries } = session.plan([entry], { includeConflicts });
      displayDiffs(mergeFileDiffs(entries.flatMap(({ diffs }) => diffs)));
      const proceed = yield* prompter.confirm({
        message: `Apply ${entry.task.label}?`,
      });
      if (proceed === null) {
        return null;
      }
      if (proceed) {
        confirmed.push(entry.task);
      }
    }
    return yield* refineTaskChoices(
      confirmed,
      session.runtime.cwd,
      session.profile
    );
  });
}

/** Nothing to apply is a success unless a task in the project failed. */
function reportNothingApplied(session: CommandSession, message: string): void {
  const errors = session.failedTasks.map(resolveFailureMessage);
  if (errors.length > 0) {
    session.reportIdle('blocked', message, { errors });
  } else {
    session.reportIdle('empty', message);
  }
}

/** Warn about skipped tasks so check failures stay distinct from conflicts. */
function warnSkippedBulk(
  { failedTasks, tasks }: CommandSession,
  includeConflicts: boolean
): void {
  if (failedTasks.length > 0) {
    const ids = failedTasks.map((entry) => entry.task.id);
    logWarn(`Tasks with failed checks skipped: ${ids.join(', ')}`);
  }
  const hasConflict = tasks.some(
    (entry) => entry.status === 'conflict' && entry.error === undefined
  );
  if (hasConflict && !includeConflicts) {
    logWarn(
      'Conflicting tasks skipped. Pass --include-conflicts to apply them anyway.'
    );
  }
}

/** `add` without a task ID: pick and confirm tasks, or take them all. */
export function runInteractive(
  session: CommandSession,
  args: RunCommandArgs & { all?: boolean }
): Effect.Effect<void, CliError, CliServices> {
  return Effect.gen(function* () {
    const { runtime, tasks } = session;
    const includeConflicts = args.includeConflicts === true;

    if (tasks.length === 0) {
      session.reportIdle('empty', 'No tasks applicable for this project');
      return;
    }
    if (runtime.quiet && !args.all) {
      reportNothingApplied(
        session,
        'Interactive mode requires a terminal. Use a task ID instead.'
      );
      return;
    }

    const picked = args.all ? null : yield* selectTasksGrouped(tasks);
    if (!(args.all || picked)) {
      reportCancelled(session.runtime.format);
      return;
    }
    const selected = tasks.filter((entry) =>
      picked
        ? picked.includes(entry.task.id)
        : entry.error === undefined &&
          isActionableStatus(entry.status, includeConflicts)
    );
    if (selected.length === 0) {
      reportNothingApplied(session, 'No tasks to apply');
      return;
    }
    if (args.all && runtime.format !== 'json') {
      warnSkippedBulk(session, includeConflicts);
    }

    const confirmed = args.all
      ? selected.map((entry) => entry.task)
      : yield* confirmSelected(session, selected, includeConflicts);
    if (confirmed === null) {
      reportCancelled(session.runtime.format);
      return;
    }
    if (confirmed.length === 0) {
      reportNothingApplied(session, 'No tasks selected');
      return;
    }

    const outcome = yield* session.apply(confirmed, {
      includeAllFailures: true,
      includeConflicts,
      recordTiming: args.timing,
    });
    // Declined tasks count as skipped, alongside apply-time skips.
    session.reportOutcome({
      ...outcome,
      skipped: selected.length - outcome.applied,
    });
  });
}
