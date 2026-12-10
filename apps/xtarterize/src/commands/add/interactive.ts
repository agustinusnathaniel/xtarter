import { logWarn } from '@xtarterize/core';
import { Effect } from 'effect';

import type {
  RunInteractiveOptions,
  TaskWithStatus,
} from '@/commands/add/types.js';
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
  selected: Array<TaskWithStatus>;
  session: CommandSession;
}): Effect.Effect<Array<TaskWithStatus> | null, CliError, CliServices> {
  return Effect.gen(function* () {
    const { includeConflicts, jsonMode, selected, session } = options;
    const prompter = yield* Prompter;
    const confirmed: Array<TaskWithStatus> = [];

    for (const entry of selected) {
      const plan = yield* session.plan({
        includeConflicts,
        tasks: [entry.task],
      });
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
  const checkErrors = session.checkErrorMessages;
  session.reportOutcome(
    checkErrors.length > 0
      ? session.blocked(message, { errors: checkErrors })
      : session.empty(message)
  );
}

/**
 * Filter the `--all` selection: a check-threw task carries status 'conflict'
 * with the real failure in `checkErrors` (see `runSingleTask` upfront check).
 * Exclude those IDs so `--all --include-conflicts` never presents them as
 * applicable conflicts; `session.plan` would drop them post-hoc and
 * `executeConfirmed` still reports them via `includeCheckErrors`.
 */
function filterAllSelection(
  tasksWithStatus: Array<TaskWithStatus>,
  includeConflicts: boolean,
  checkErrors: ReadonlyMap<string, string>
): Array<TaskWithStatus> {
  return tasksWithStatus.filter(
    (entry) =>
      !checkErrors.has(entry.task.id) &&
      isActionableStatus(entry.status, includeConflicts)
  );
}

/** Warn about skipped tasks so check failures stay distinct from conflicts. */
function warnSkippedBulk(
  tasksWithStatus: Array<TaskWithStatus>,
  includeConflicts: boolean,
  checkErrors: ReadonlyMap<string, string>
): void {
  const checkFailedIds = tasksWithStatus
    .filter((entry) => checkErrors.has(entry.task.id))
    .map((entry) => entry.task.id);
  if (checkFailedIds.length > 0) {
    logWarn(`Tasks with failed checks skipped: ${checkFailedIds.join(', ')}`);
  }
  // `checkErrors` IDs also carry status 'conflict'; only real conflicts
  // belong in the generic skip hint so check failures stay distinct.
  if (
    !includeConflicts &&
    tasksWithStatus.some(
      (entry) => entry.status === 'conflict' && !checkErrors.has(entry.task.id)
    )
  ) {
    logWarn(
      'Conflicting tasks skipped. Pass --include-conflicts to apply them anyway.'
    );
  }
}

function executeConfirmed(options: {
  confirmed: Array<TaskWithStatus>;
  includeConflicts: boolean;
  recordTiming: boolean;
  selected: Array<TaskWithStatus>;
  session: CommandSession;
}): Effect.Effect<void, CliError, CliServices> {
  return Effect.gen(function* () {
    const { confirmed, includeConflicts, recordTiming, selected, session } =
      options;
    // One apply for the whole confirmed selection: one backup set and one run
    // manifest, so `undo` restores the entire `add`.
    const outcome = yield* session.apply(
      confirmed.map((entry) => entry.task),
      {
        includeCheckErrors: true,
        includeConflicts,
        recordTiming,
      }
    );
    // Declined tasks count as skipped, alongside apply-time skips.
    session.reportOutcome({
      ...outcome,
      skipped: selected.length - outcome.applied,
    });
  });
}

/** Build task statuses, gate on a terminal, and resolve the selection. */
export function selectTasksToApply(options: {
  allFlag: boolean | undefined;
  includeConflicts: boolean;
  jsonMode: boolean;
  session: CommandSession;
}): Effect.Effect<Array<TaskWithStatus> | null, CliError, CliServices> {
  return Effect.gen(function* () {
    const { allFlag, includeConflicts, jsonMode, session } = options;
    const { runtime } = session;
    const tasksWithStatus: Array<TaskWithStatus> = session.tasks.map(
      (task) => ({
        status: session.statuses.get(task.id) ?? 'new',
        task,
      })
    );

    if (runtime.quiet && !allFlag) {
      reportEmptyOutcome(
        session,
        'Interactive mode requires a terminal. Use a task ID instead.'
      );
      return null;
    }

    let selected: Array<TaskWithStatus> | null;
    if (allFlag) {
      selected = filterAllSelection(
        tasksWithStatus,
        includeConflicts,
        session.checkErrors
      );
    } else {
      const selectedIds = yield* selectTasksGrouped(
        tasksWithStatus,
        session.checkErrors
      );
      selected =
        selectedIds === null
          ? null
          : tasksWithStatus.filter((entry) =>
              selectedIds.includes(entry.task.id)
            );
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
      warnSkippedBulk(tasksWithStatus, includeConflicts, session.checkErrors);
    }

    return selected;
  });
}

function narrowConfirmed(options: {
  confirmed: Array<TaskWithStatus>;
  session: CommandSession;
}): Effect.Effect<Array<TaskWithStatus> | null, CliError, CliServices> {
  return Effect.gen(function* () {
    const { confirmed, session } = options;
    const refined = yield* refineTaskChoices(
      confirmed.map((entry) => entry.task),
      session.runtime.cwd,
      session.profile
    );
    if (refined === null) {
      return null;
    }
    const byId = new Map(refined.map((task) => [task.id, task] as const));
    return confirmed.flatMap((entry) => {
      const task = byId.get(entry.task.id);
      return task === undefined ? [] : [{ ...entry, task }];
    });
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

    let confirmed: Array<TaskWithStatus> | null = selected;
    if (!allFlag) {
      confirmed = yield* confirmSelected({
        includeConflicts,
        jsonMode,
        selected,
        session,
      });
    }
    if (confirmed === null) {
      session.reportOutcome(session.cancelled());
      return;
    }

    let narrowed = confirmed;
    if (!allFlag) {
      const refined = yield* narrowConfirmed({ confirmed, session });
      if (refined === null) {
        session.reportOutcome(session.cancelled());
        return;
      }
      if (refined.length === 0) {
        reportEmptyOutcome(session, 'No tasks selected');
        return;
      }
      narrowed = refined;
    }

    yield* executeConfirmed({
      confirmed: narrowed,
      includeConflicts,
      recordTiming,
      selected,
      session,
    });
  });
}
