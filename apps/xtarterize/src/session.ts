import type {
  ApplyPlan,
  ApplyTiming,
  BackupError,
  DepsInstaller,
  FileDiff,
  ProcessRunner,
  ProjectProfile,
  ResolvedTask,
  ResolveTiming,
  Task,
  TaskError,
  TaskSelectionConfig,
  TaskStatus,
} from '@xtarterize/core';
import {
  ensureXtarterizeGitignore,
  executePlan,
  loadSelectionConfig,
  logInfo,
  planTasks,
  resolveFailureMessage,
  resolveProjectTasks,
  resolveTasks,
  runPreflight,
  toTaskEffect,
} from '@xtarterize/core';
import { getAllTasks } from '@xtarterize/tasks';
import { Effect } from 'effect';

import { mergeFileDiffs } from '@/ui/merge-file-diffs.js';
import {
  reportCommandFailure,
  reportPreflightFailure,
  reportSessionOutcome,
} from '@/ui/reporter.js';
import type { RuntimeArgs, RuntimeContext } from '@/utils/runtime.js';
import {
  resolveRuntimeContext,
  validateFormat,
  wantsJsonMode,
} from '@/utils/runtime.js';

export type SessionOutcomeKind =
  'apply' | 'blocked' | 'cancelled' | 'dry-run' | 'empty';

/** Status values a single-task outcome can expose in the JSON payload. */
export type SessionTaskOutcome = TaskStatus | 'not-applicable';

export interface SessionOutcome {
  applied: number;
  applyTiming?: ApplyTiming;
  diffs: Array<FileDiff>;
  errors: Array<string>;
  hint?: string;
  kind: SessionOutcomeKind;
  message?: string;
  ok: boolean;
  recordTiming?: boolean;
  skipped: number;
  taskId?: string;
  taskStatus?: SessionTaskOutcome;
  timing: ResolveTiming;
}

export interface SessionIdleDetails {
  errors?: Array<string>;
  hint?: string;
  taskId?: string;
  taskStatus?: SessionTaskOutcome;
}

export interface SessionOpenOptions {
  /** Keep the session usable when preflight fails (`doctor` opts out). */
  allowInvalidProject?: boolean;
  /** Transform the discovered tasks before status resolution (compose order). */
  orderTasks?: (tasks: Array<Task>, runtime: RuntimeContext) => Array<Task>;
}

export interface SessionApplyOptions {
  /** Also report the failures of tasks that are not part of this run. */
  includeAllFailures?: boolean;
  includeConflicts?: boolean;
  recordTiming?: boolean;
}

interface SessionContext {
  allTasks: Array<Task>;
  profile: ProjectProfile;
  runtime: RuntimeContext;
  selection: TaskSelectionConfig;
  tasks: Array<ResolvedTask>;
  timing: ResolveTiming;
}

/**
 * Owns one command lifecycle: preview or apply a selection of the project's
 * resolved tasks, and report the outcome.
 */
export class CommandSession {
  readonly allTasks: Array<Task>;
  readonly profile: ProjectProfile;
  readonly runtime: RuntimeContext;
  readonly selection: TaskSelectionConfig;
  /** The applicable tasks, resolved once when the session opened. */
  readonly tasks: Array<ResolvedTask>;
  readonly timing: ResolveTiming;

  constructor(context: SessionContext) {
    this.allTasks = context.allTasks;
    this.profile = context.profile;
    this.runtime = context.runtime;
    this.selection = context.selection;
    this.tasks = context.tasks;
    this.timing = context.timing;
  }

  /** Applicable tasks whose resolution failed. */
  get failedTasks(): Array<ResolvedTask> {
    return this.tasks.filter((entry) => entry.error !== undefined);
  }

  /** Read the project again for these tasks. */
  resolve(
    tasks: Array<Task>
  ): Effect.Effect<Array<ResolvedTask>, never, ProcessRunner> {
    return resolveTasks(tasks, this.runtime.cwd, this.profile);
  }

  plan(
    tasks: Array<ResolvedTask>,
    options: { includeConflicts?: boolean } = {}
  ): ApplyPlan {
    const plan = planTasks(tasks, options);
    if (!this.runtime.quiet) {
      for (const { skipped, status, task } of plan.entries) {
        if (skipped && status === 'conflict') {
          logInfo(`Skipping conflict: ${task.label} (${task.id})`);
        }
      }
    }
    return plan;
  }

  /** Outcome of previewing tasks; it renders what the session already read. */
  dryRun(tasks: Array<ResolvedTask>): SessionOutcome {
    const { entries } = this.plan(tasks, { includeConflicts: true });
    const diffs = mergeFileDiffs(entries.flatMap((entry) => entry.diffs));
    const errors = entries
      .filter((entry) => entry.error !== undefined)
      .map(resolveFailureMessage);
    return {
      applied: 0,
      diffs,
      errors,
      kind: 'dry-run',
      ok: diffs.length === 0 && errors.length === 0,
      skipped: entries.filter((entry) => entry.skipped).length,
      timing: this.timing,
    };
  }

  /**
   * Apply tasks as one run: one backup set and one manifest for `undo`. The
   * tasks resolve again first, because the user may have edited files while
   * a prompt was open and the backups must cover what is written.
   */
  apply(
    tasks: Array<Task>,
    options: SessionApplyOptions = {}
  ): Effect.Effect<SessionOutcome, BackupError, DepsInstaller | ProcessRunner> {
    return Effect.gen({ self: this }, function* () {
      const selected = new Set(tasks.map((task) => task.id));
      const otherFailures = options.includeAllFailures
        ? this.failedTasks.filter((entry) => !selected.has(entry.task.id))
        : [];
      const plan = this.plan(
        [...(yield* this.resolve(tasks)), ...otherFailures],
        { includeConflicts: options.includeConflicts }
      );
      const result = yield* executePlan({
        cwd: this.runtime.cwd,
        plan,
        profile: this.profile,
        quiet: this.runtime.quiet,
      });
      return {
        applied: result.applied,
        applyTiming: result.timing,
        diffs: [],
        errors: result.errors,
        kind: 'apply' as const,
        ok: result.errors.length === 0,
        recordTiming: options.recordTiming,
        skipped: result.skipped,
        timing: this.timing,
      };
    });
  }

  /** Report an outcome and fail the process when it reports errors. */
  reportOutcome(outcome: SessionOutcome): void {
    reportSessionOutcome(outcome, this.runtime);
    if (!outcome.ok) {
      process.exitCode = 1;
    }
  }

  /** Report a run that wrote nothing. Only `blocked` fails the process. */
  reportIdle(
    kind: 'blocked' | 'cancelled' | 'empty',
    message: string,
    details: SessionIdleDetails = {}
  ): void {
    const { errors = kind === 'blocked' ? [message] : [] } = details;
    this.reportOutcome({
      ...details,
      applied: 0,
      diffs: [],
      errors,
      kind,
      message,
      ok: kind !== 'blocked',
      skipped: 0,
      timing: this.timing,
    });
  }
}

/**
 * Open a session for a command: the runtime (see `openRuntime`), then every
 * applicable task, resolved. Returns null after a reported open failure.
 */
export function openSession(
  args: RuntimeArgs,
  options: SessionOpenOptions = {}
): Effect.Effect<CommandSession | null, TaskError, ProcessRunner> {
  return Effect.gen(function* () {
    const runtime = yield* openRuntime(args, options);
    if (!runtime) {
      return null;
    }
    const { ejectLintConfigs } = runtime;
    const discovered = getAllTasks({ ejectLintConfigs });
    const allTasks = options.orderTasks?.(discovered, runtime) ?? discovered;
    const resolved = yield* resolveProjectTasks(runtime.cwd, allTasks);
    const selection = yield* loadSelectionConfig(runtime.cwd);
    return new CommandSession({ ...resolved, allTasks, runtime, selection });
  });
}

/**
 * Open the runtime context: ensure the gitignore entry and run preflight,
 * rendering a failure as terminal or JSON text and failing the process.
 * Commands that need no task state (`restore`, `undo`, `doctor`) stop here.
 */
export function openRuntime(
  args: RuntimeArgs,
  options: Pick<SessionOpenOptions, 'allowInvalidProject'> = {}
): Effect.Effect<RuntimeContext | null, TaskError, ProcessRunner> {
  return Effect.gen(function* () {
    const validated = validateFormat(args.format);
    if ('error' in validated) {
      yield* Effect.sync(() => {
        reportCommandFailure(
          wantsJsonMode(args),
          { error: validated.error },
          () => {
            console.error(validated.error);
          }
        );
      });
      return null;
    }
    const runtime = resolveRuntimeContext(args);
    yield* toTaskEffect('ensure-gitignore', () =>
      ensureXtarterizeGitignore(runtime.cwd)
    );
    const preflight = yield* toTaskEffect('preflight', () =>
      runPreflight(runtime.cwd)
    );
    if (!(preflight.valid || options.allowInvalidProject)) {
      yield* Effect.sync(() => {
        reportPreflightFailure(preflight.errors, runtime.format);
        process.exitCode = 1;
      });
      return null;
    }
    return runtime;
  });
}
