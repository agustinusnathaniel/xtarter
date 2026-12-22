import type {
  BackupError,
  DepsInstaller,
  ProcessRunner,
  ProjectProfile,
  ResolvedTask,
  Task,
  TaskStatus,
} from '@xtarterize/core';
import {
  applyTaskSelection,
  logInfo,
  logWarn,
  pc,
  resolveFailureMessage,
  unsupportedToolsNotice,
} from '@xtarterize/core';
import { Effect } from 'effect';

import type { CliError, CliServices } from '@/runtime.js';
import type { CommandSession } from '@/session.js';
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
  /** Persisted selection: when non-empty, restrict runs to these IDs */
  configOnly?: Array<string>;
  /** Persisted selection: task IDs always excluded */
  configSkip?: Array<string>;
  only?: string;
  skip?: string;
}

/**
 * Pick the tasks a run acts on: selected, and in an actionable status. Tasks
 * that failed to resolve are returned apart, because they never apply.
 */
export function resolveActionableTasks(
  tasks: Array<ResolvedTask>,
  options: ResolveActionableTasksOptions
): { actionable: Array<ResolvedTask>; failed: Array<ResolvedTask> } {
  const selected = new Set(
    applyTaskSelection(
      tasks.map((entry) => entry.task),
      {
        cliOnly: options.only,
        cliSkip: options.skip,
        configOnly: options.configOnly,
        configSkip: options.configSkip,
      }
    )
  );
  const candidates = tasks.filter(
    (entry) =>
      selected.has(entry.task) &&
      options.actionableStatuses.includes(entry.status)
  );
  return {
    actionable: candidates.filter((entry) => entry.error === undefined),
    failed: candidates.filter((entry) => entry.error !== undefined),
  };
}

function warnUnknownSelection(
  selection: { skip: Array<string>; only: Array<string> },
  tasks: Array<ResolvedTask>,
  quiet: boolean
): void {
  if (quiet || selection.skip.length + selection.only.length === 0) {
    return;
  }
  const unknown = [...selection.skip, ...selection.only].filter(
    (id) => !tasks.some((entry) => entry.task.id === id)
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
): Effect.Effect<void, BackupError, DepsInstaller | ProcessRunner> {
  return Effect.gen(function* () {
    const outcome = yield* session.apply(tasks, {
      includeAllFailures: true,
      includeConflicts: args.includeConflicts,
      recordTiming: args.timing,
    });
    session.reportOutcome(outcome);
  });
}

/** Preview tasks. Failures anywhere in the project keep the outcome failed. */
function reportDryRun(
  session: CommandSession,
  tasks: Array<ResolvedTask>
): void {
  session.reportOutcome(session.dryRun([...tasks, ...session.failedTasks]));
}

function refineAndApply(
  session: CommandSession,
  tasks: Array<ResolvedTask>,
  args: RunCommandArgs
): Effect.Effect<void, CliError, CliServices> {
  return Effect.gen(function* () {
    const refined = yield* refineTaskChoices(
      tasks.map((entry) => entry.task),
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
  tasks: Array<ResolvedTask>,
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
      reportDryRun(session, tasks);
      return;
    }
    if (action !== 'select') {
      yield* refineAndApply(session, tasks, args);
      return;
    }
    const selected = yield* selectTasks(tasks);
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
      tasks.filter((entry) => selectedIds.has(entry.task.id)),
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
    const { profile, runtime, selection, tasks } = session;
    if (!runtime.quiet) {
      console.log('');
      console.log(`${pc.bold(`Framework: ${profile.framework ?? 'none'}`)}`);
      console.log(`${pc.bold(`Bundler: ${profile.bundler ?? 'none'}`)}`);
      console.log(`${pc.bold(`Package Manager: ${profile.packageManager}`)}`);
      console.log('');
      warnUnsupportedTools(profile);
    }
    warnUnknownSelection(selection, tasks, runtime.quiet);
    const { actionable, failed } = resolveActionableTasks(tasks, {
      actionableStatuses: options.actionableStatuses,
      configOnly: selection.only,
      configSkip: selection.skip,
      only: args.only,
      skip: args.skip,
    });
    const failedIds = failed.map((entry) => entry.task.id).join(', ');
    if (failed.length > 0 && !runtime.quiet) {
      logWarn(`Tasks with failed checks skipped: ${failedIds}`);
    }
    if (actionable.length === 0) {
      session.reportOutcome(
        failed.length > 0
          ? session.blocked(
              `Tasks with failed checks cannot be applied: ${failedIds}`,
              { errors: failed.map(resolveFailureMessage) }
            )
          : session.empty(options.emptyMessage)
      );
      return;
    }
    if (!runtime.quiet) {
      displayPlan(actionable);
    }
    if (args.dryRun) {
      reportDryRun(session, actionable);
      return;
    }
    if (args.yes || runtime.quiet) {
      yield* applyTasks(
        session,
        actionable.map((entry) => entry.task),
        args
      );
      return;
    }
    yield* promptAndApply(session, actionable, {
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
