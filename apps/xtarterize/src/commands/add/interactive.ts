import type { ResolvedTask, Task } from '@xtarterize/core';
import { logWarn, resolveFailureMessage } from '@xtarterize/core';
import { Effect } from 'effect';

import type { RunInteractiveOptions } from '@/commands/add/types.js';
import type { CliError, CliServices } from '@/runtime.js';
import type { CommandSession } from '@/session.js';
import { displayDiffs } from '@/ui/diff-display.js';
import { mergeFileDiffs } from '@/ui/merge-file-diffs.js';
import { Prompter } from '@/ui/prompter.js';
import { selectTasksGrouped } from '@/ui/select-menu.js';
import { refineTaskChoices } from '@/ui/task-choices.js';
import { isActionableStatus } from '@/utils/display.js';

function confirmSelected(options: {
  includeConflicts: boolean;
  jsonMode: boolean;
  selected: Array<ResolvedTask>;
  session: CommandSession;
}): Effect.Effect<Array<ResolvedTask> | null, CliError, CliServices> {
  return Effect.gen(function* () {
    const { includeConflicts, jsonMode, selected, session } = options;
    const prompter = yield* Prompter;
    const confirmed: Array<ResolvedTask> = [];

    for (const entry of selected) {
      // A failed task cannot apply; the outcome reports its error.
      if (entry.error !== undefined) {
        continue;
      }
      const plan = session.plan([entry], { includeConflicts });
      if (!jsonMode) {
        displayDiffs(
          mergeFileDiffs(plan.entries[0]?.diffs ?? []),
          session.runtime.format
        );
      }
      const proceed = yield* prompter.confirm({
        message: `Apply ${entry.task.label}?`,
      });
      if (proceed === null) {
        return null;
      }
      if (proceed) {
        confirmed.push(entry);
      }
    }

    return confirmed;
  });
}

function reportEmptyOutcome(session: CommandSession, message: string): void {
  const errors = session.failedTasks.map(resolveFailureMessage);
  session.reportOutcome(
    errors.length > 0
      ? session.blocked(message, { errors })
      : session.empty(message)
  );
}

/** Warn about skipped tasks so check failures stay distinct from conflicts. */
function warnSkippedBulk(
  session: CommandSession,
  includeConflicts: boolean
): void {
  const { failedTasks, tasks } = session;
  if (failedTasks.length > 0) {
    const ids = failedTasks.map((entry) => entry.task.id);
    logWarn(`Tasks with failed checks skipped: ${ids.join(', ')}`);
  }
  if (
    !includeConflicts &&
    tasks.some(
      (entry) => entry.status === 'conflict' && entry.error === undefined
    )
  ) {
    logWarn(
      'Conflicting tasks skipped. Pass --include-conflicts to apply them anyway.'
    );
  }
}

function executeConfirmed(options: {
  confirmed: Array<Task>;
  includeConflicts: boolean;
  recordTiming: boolean;
  selected: Array<ResolvedTask>;
  session: CommandSession;
}): Effect.Effect<void, CliError, CliServices> {
  return Effect.gen(function* () {
    const { confirmed, includeConflicts, recordTiming, selected, session } =
      options;
    // One apply for the whole confirmed selection: one backup set and one run
    // manifest, so `undo` restores the entire `add`.
    const outcome = yield* session.apply(confirmed, {
      includeAllFailures: true,
      includeConflicts,
      recordTiming,
    });
    // Declined tasks count as skipped, alongside apply-time skips.
    session.reportOutcome({
      ...outcome,
      skipped: selected.length - outcome.applied,
    });
  });
}

/** Gate on a terminal, then resolve the selection. */
export function selectTasksToApply(options: {
  allFlag: boolean | undefined;
  includeConflicts: boolean;
  jsonMode: boolean;
  session: CommandSession;
}): Effect.Effect<Array<ResolvedTask> | null, CliError, CliServices> {
  return Effect.gen(function* () {
    const { allFlag, includeConflicts, jsonMode, session } = options;
    const { runtime, tasks } = session;

    if (runtime.quiet && !allFlag) {
      reportEmptyOutcome(
        session,
        'Interactive mode requires a terminal. Use a task ID instead.'
      );
      return null;
    }

    let selected: Array<ResolvedTask> | null;
    if (allFlag) {
      selected = tasks.filter(
        (entry) =>
          entry.error === undefined &&
          isActionableStatus(entry.status, includeConflicts)
      );
    } else {
      const selectedIds = yield* selectTasksGrouped(tasks);
      selected =
        selectedIds === null
          ? null
          : tasks.filter((entry) => selectedIds.includes(entry.task.id));
    }
    if (selected === null) {
      session.reportOutcome(session.cancelled());
      return null;
    }
    if (selected.length === 0) {
      reportEmptyOutcome(session, 'No tasks to apply');
      return null;
    }

    if (allFlag && !jsonMode) {
      warnSkippedBulk(session, includeConflicts);
    }

    return selected;
  });
}

/** The interactive `add` flow as one program: select, confirm, apply. */
export function runInteractive(
  options: RunInteractiveOptions
): Effect.Effect<void, CliError, CliServices> {
  return Effect.gen(function* () {
    const { all: allFlag, includeConflicts, recordTiming, session } = options;
    const { runtime, tasks } = session;
    const jsonMode = runtime.format === 'json';

    if (tasks.length === 0) {
      session.reportOutcome(
        session.empty('No tasks applicable for this project')
      );
      return;
    }

    const selected = yield* selectTasksToApply({
      allFlag,
      includeConflicts,
      jsonMode,
      session,
    });
    if (selected === null) {
      return;
    }

    let confirmed = selected.map((entry) => entry.task);
    if (!allFlag) {
      const accepted = yield* confirmSelected({
        includeConflicts,
        jsonMode,
        selected,
        session,
      });
      const refined =
        accepted === null
          ? null
          : yield* refineTaskChoices(
              accepted.map((entry) => entry.task),
              runtime.cwd,
              session.profile
            );
      if (refined === null) {
        session.reportOutcome(session.cancelled());
        return;
      }
      if (refined.length === 0) {
        reportEmptyOutcome(session, 'No tasks selected');
        return;
      }
      confirmed = refined;
    }

    yield* executeConfirmed({
      confirmed,
      includeConflicts,
      recordTiming,
      selected,
      session,
    });
  });
}
