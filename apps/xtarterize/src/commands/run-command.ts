import type {
  BackupError,
  DepsInstaller,
  ProcessRunner,
  ProjectProfile,
  Task,
  TaskError,
  TaskStatus,
} from '@xtarterize/core';
import {
  applyTaskSelection,
  logInfo,
  logWarn,
  pc,
  unsupportedToolsNotice,
} from '@xtarterize/core';
import { Effect } from 'effect';

import type { CliError, CliServices } from '@/runtime.js';
import type { CommandSession, SessionOutcome } from '@/session.js';
import { openSession } from '@/session.js';
import { displayPlan } from '@/ui/plan-display.js';
import { Prompter } from '@/ui/prompter.js';
import { selectTasks } from '@/ui/select-menu.js';
import { refineTaskChoices } from '@/ui/task-choices.js';
import type { RuntimeContext } from '@/utils/runtime.js';

export interface RunCommandArgs {
  dryRun?: boolean;
  eject?: boolean;
  format?: string;
  includeConflicts?: boolean;
  json?: boolean;
  only?: string;
  quiet?: boolean;
  skip?: string;
  timing?: boolean;
  yes?: boolean;
}

export interface RunCommandOptions {
  actionableStatuses: Array<TaskStatus>;
  confirmMessage: string;
  emptyMessage: string;
  orderTasks?: (tasks: Array<Task>, runtime: RuntimeContext) => Array<Task>;
}

interface ResolveActionableTasksOptions {
  actionableStatuses: Array<TaskStatus>;
  /** Check failures: IDs that must never count as actionable conflicts. */
  checkErrors?: ReadonlyMap<string, string>;
  /** Persisted selection: when non-empty, restrict runs to these IDs */
  configOnly?: Array<string>;
  /** Persisted selection: task IDs always excluded */
  configSkip?: Array<string>;
  only?: string;
  skip?: string;
}

export interface ActionableResolution {
  actionable: Array<Task>;
  /** Tasks that would be actionable by status/selection but failed `check`. */
  excludedCheckFailed: Array<Task>;
}

export function resolveActionableTasks(
  tasks: Array<Task>,
  statuses: Map<string, TaskStatus>,
  options: ResolveActionableTasksOptions
): ActionableResolution {
  const selected = applyTaskSelection(tasks, {
    cliOnly: options.only,
    cliSkip: options.skip,
    configOnly: options.configOnly,
    configSkip: options.configSkip,
  });

  const actionable: Array<Task> = [];
  const excludedCheckFailed: Array<Task> = [];
  for (const t of selected) {
    const status = statuses.get(t.id);
    if (status === undefined || !options.actionableStatuses.includes(status)) {
      continue;
    }
    // A check-threw task carries status 'conflict' with the real failure in
    // `checkErrors` (see `runSingleTask` upfront check). Never count it as an
    // applicable conflict; callers surface it via warning + outcome errors.
    if (options.checkErrors?.has(t.id)) {
      excludedCheckFailed.push(t);
      continue;
    }
    actionable.push(t);
  }
  return { actionable, excludedCheckFailed };
}

function warnUnknownSelection(
  selection: { skip: Array<string>; only: Array<string> },
  tasks: Array<Task>,
  quiet: boolean
): void {
  if (quiet || selection.skip.length + selection.only.length === 0) {
    return;
  }
  const unknown = [...selection.skip, ...selection.only].filter(
    (id) => !tasks.some((t) => t.id === id)
  );
  if (unknown.length > 0) {
    logWarn(
      `Selection config references unknown task IDs: ${unknown.join(', ')}`
    );
  }
}

/** ESLint and Prettier get one explicit notice instead of quiet skips (ADR-044). */
export function warnUnsupportedTools(profile: ProjectProfile): void {
  const notice = unsupportedToolsNotice(profile.existing);
  if (notice) {
    logWarn(notice);
  }
}

function applyTasks(
  session: CommandSession,
  tasks: Array<Task>,
  args: RunCommandArgs
): Effect.Effect<void, TaskError | BackupError, DepsInstaller | ProcessRunner> {
  return Effect.gen(function* () {
    // Mirror the interactive `add` flow: session-wide check failures stay in
    // the machine-readable outcome even though the tasks are not applied.
    const outcome = yield* session.apply(tasks, {
      includeCheckErrors: true,
      includeConflicts: args.includeConflicts,
      recordTiming: args.timing,
    });
    session.reportOutcome(outcome);
  });
}

/**
 * Merge session-wide check failures into a dry-run outcome so excluded
 * check-threw tasks stay visible (and keep `ok: false`) after being removed
 * from the actionable set. `consola` warnings stay on stderr, so JSON stdout
 * keeps parsing.
 */
function withSessionCheckErrors(
  outcome: SessionOutcome,
  session: CommandSession
): SessionOutcome {
  const extra = session.checkErrorMessages.filter(
    (message) => !outcome.errors.includes(message)
  );
  if (extra.length === 0) {
    return outcome;
  }
  return {
    ...outcome,
    dryRunFailures: (outcome.dryRunFailures ?? 0) + extra.length,
    errors: [...outcome.errors, ...extra],
    ok: false,
  };
}

function refineAndApply(
  session: CommandSession,
  tasks: Array<Task>,
  args: RunCommandArgs
): Effect.Effect<void, CliError, CliServices> {
  return Effect.gen(function* () {
    const refined = yield* refineTaskChoices(
      tasks,
      session.runtime.cwd,
      session.profile
    );
    if (refined === null) {
      session.reportOutcome(session.cancelled());
      return;
    }
    if (refined.length === 0) {
      logInfo('No tasks selected');
      return;
    }
    yield* applyTasks(session, refined, args);
  });
}

function promptAndApply(
  session: CommandSession,
  tasks: Array<Task>,
  { args, confirmMessage }: { args: RunCommandArgs; confirmMessage: string }
): Effect.Effect<void, CliError, CliServices> {
  return Effect.gen(function* () {
    const prompter = yield* Prompter;
    const action = yield* prompter.select({
      message: confirmMessage,
      options: [
        { label: 'Apply all', value: 'apply-all' },
        { label: 'Select tasks', value: 'select' },
        { label: 'Dry run', value: 'dry-run' },
        { label: 'Quit', value: 'quit' },
      ],
    });
    if (action === null || action === 'quit') {
      session.reportOutcome(session.cancelled());
      return;
    }
    if (action === 'dry-run') {
      const outcome = yield* session.dryRun(tasks);
      session.reportOutcome(withSessionCheckErrors(outcome, session));
      return;
    }
    if (action !== 'select') {
      yield* refineAndApply(session, tasks, args);
      return;
    }
    const selected = yield* selectTasks(
      tasks,
      session.statuses,
      session.checkErrors
    );
    if (selected === null) {
      session.reportOutcome(session.cancelled());
      return;
    }
    if (selected.length === 0) {
      logInfo('No tasks selected');
      return;
    }
    const selectedIds = new Set(selected);
    yield* refineAndApply(
      session,
      tasks.filter((task) => selectedIds.has(task.id)),
      args
    );
  });
}

function runSession(
  session: CommandSession,
  args: RunCommandArgs,
  options: RunCommandOptions
): Effect.Effect<void, CliError, CliServices> {
  return Effect.gen(function* () {
    const { profile, runtime, selection, statuses, tasks } = session;
    if (!runtime.quiet) {
      console.log('');
      console.log(`${pc.bold(`Framework: ${profile.framework ?? 'none'}`)}`);
      console.log(`${pc.bold(`Bundler: ${profile.bundler ?? 'none'}`)}`);
      console.log(`${pc.bold(`Package Manager: ${profile.packageManager}`)}`);
      console.log('');
      warnUnsupportedTools(profile);
    }
    warnUnknownSelection(selection, tasks, runtime.quiet);
    const { actionable: actionableTasks, excludedCheckFailed } =
      resolveActionableTasks(tasks, statuses, {
        actionableStatuses: options.actionableStatuses,
        checkErrors: session.checkErrors,
        configOnly: selection.only,
        configSkip: selection.skip,
        only: args.only,
        skip: args.skip,
      });
    if (actionableTasks.length === 0) {
      // `resolveActionableTasks` no longer sweeps check-threw tasks into the
      // actionable set. When every candidate failed `check`, report the
      // failure instead of an empty "no updates" outcome.
      if (excludedCheckFailed.length > 0) {
        const ids = excludedCheckFailed.map((task) => task.id);
        if (!runtime.quiet) {
          logWarn(`Tasks with failed checks skipped: ${ids.join(', ')}`);
        }
        session.reportOutcome(
          session.blocked(
            `Tasks with failed checks cannot be applied: ${ids.join(', ')}`,
            {
              errors: excludedCheckFailed.map(
                (task) =>
                  `Failed to check ${task.id}: ${session.checkErrors.get(task.id)}`
              ),
            }
          )
        );
        return;
      }
      session.reportOutcome(session.empty(options.emptyMessage));
      return;
    }
    if (excludedCheckFailed.length > 0 && !runtime.quiet) {
      logWarn(
        `Tasks with failed checks skipped: ${excludedCheckFailed.map((task) => task.id).join(', ')}`
      );
    }
    if (!runtime.quiet) {
      displayPlan(actionableTasks, statuses);
    }
    if (args.dryRun) {
      const outcome = yield* session.dryRun(actionableTasks);
      session.reportOutcome(withSessionCheckErrors(outcome, session));
      return;
    }
    if (args.yes || runtime.quiet) {
      yield* applyTasks(session, actionableTasks, args);
      return;
    }
    yield* promptAndApply(session, actionableTasks, {
      args,
      confirmMessage: options.confirmMessage,
    });
  });
}

/** The whole init/sync run pipeline as one program: open, select, apply. */
export function runCommand(
  args: RunCommandArgs,
  options: RunCommandOptions
): Effect.Effect<void, CliError, CliServices> {
  return Effect.gen(function* () {
    const session = yield* openSession(args, {
      orderTasks: options.orderTasks,
    });
    if (!session) {
      return;
    }
    yield* runSession(session, args, options);
  });
}
