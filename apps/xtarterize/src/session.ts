import type {
  ApplyPlan,
  ApplyResult,
  ApplyTiming,
  BackupError,
  DepsInstaller,
  FileDiff,
  ProcessRunner,
  ProjectProfile,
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
  planTasks,
  resolveProjectTasks,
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
  dryRunFailures?: number;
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

export interface SessionPlanOptions {
  includeConflicts?: boolean;
  tasks: Array<Task>;
}

export interface SessionApplyOptions {
  includeCheckErrors?: boolean;
  includeConflicts?: boolean;
  recordTiming?: boolean;
  taskId?: string;
  taskStatus?: SessionTaskOutcome;
}

export interface SessionOutcomeOptions extends SessionApplyOptions {
  /** Override the reported skipped count (interactive add counts declines). */
  skipped?: number;
}

interface SessionContext {
  allTasks: Array<Task>;
  checkErrors: Map<string, string>;
  profile: ProjectProfile;
  runtime: RuntimeContext;
  selection: TaskSelectionConfig;
  statuses: Map<string, TaskStatus>;
  tasks: Array<Task>;
  timing: ResolveTiming;
}

export function buildDryRunOutcome(
  plan: ApplyPlan,
  timing: ResolveTiming
): SessionOutcome {
  const failures = plan.entries.filter(
    (entry) => entry.dryRunError !== undefined || entry.checkError !== undefined
  ).length;
  const diffs = mergeFileDiffs(plan.entries.flatMap((entry) => entry.diffs));
  const errors = plan.entries.flatMap((entry) => {
    if (entry.dryRunError !== undefined) {
      return [entry.dryRunError];
    }
    if (entry.checkError !== undefined) {
      return [`${entry.task.id}: ${entry.checkError}`];
    }
    return [];
  });
  return {
    applied: 0,
    diffs,
    dryRunFailures: failures,
    errors,
    kind: 'dry-run',
    ok: diffs.length === 0 && failures === 0,
    skipped: plan.entries.filter((entry) => entry.skipped).length,
    timing,
  };
}

/**
 * Owns one command lifecycle: open the project, plan a task set, execute the
 * plan, and report the outcome. The session never writes to the console;
 * `reportOutcome` delegates to the terminal/JSON reporter and fails the
 * process when the outcome reports errors.
 */
export class CommandSession {
  readonly allTasks: Array<Task>;
  /** Per-task check failures collected during status resolution. */
  readonly checkErrors: Map<string, string>;
  readonly profile: ProjectProfile;
  readonly runtime: RuntimeContext;
  readonly selection: TaskSelectionConfig;
  readonly statuses: Map<string, TaskStatus>;
  readonly tasks: Array<Task>;
  readonly timing: ResolveTiming;

  private constructor(context: SessionContext) {
    this.allTasks = context.allTasks;
    this.checkErrors = context.checkErrors;
    this.profile = context.profile;
    this.runtime = context.runtime;
    this.selection = context.selection;
    this.statuses = context.statuses;
    this.tasks = context.tasks;
    this.timing = context.timing;
  }

  /** Discover and resolve tasks for an already opened runtime. */
  static resolve(
    runtime: RuntimeContext,
    orderTasks: SessionOpenOptions['orderTasks']
  ): Effect.Effect<CommandSession, TaskError, ProcessRunner> {
    return Effect.gen(function* () {
      const discovered = getAllTasks({
        ejectLintConfigs: runtime.ejectLintConfigs,
      });
      const tasks = orderTasks ? orderTasks(discovered, runtime) : discovered;
      const resolved = yield* resolveProjectTasks(runtime.cwd, tasks);
      const selection = yield* loadSelectionConfig(runtime.cwd);
      return new CommandSession({
        allTasks: tasks,
        checkErrors: resolved.checkErrors,
        profile: resolved.profile,
        runtime,
        selection,
        statuses: resolved.statuses,
        tasks: resolved.tasks,
        timing: resolved.timing,
      });
    });
  }

  /** Per-task check failures formatted like `ApplyResult.errors` entries. */
  get checkErrorMessages(): Array<string> {
    return [...this.checkErrors].map(
      ([taskId, detail]) => `Failed to check ${taskId}: ${detail}`
    );
  }

  plan(
    options: SessionPlanOptions
  ): Effect.Effect<ApplyPlan, TaskError, DepsInstaller | ProcessRunner> {
    // Precomputed statuses cannot carry check error detail (see
    // `collectTaskChecks`): a check-threw task looks like a healthy conflict.
    // Partition cached check failures out before planning so they are never
    // dry-run or applied, then merge synthetic entries that preserve the
    // request order and keep the checkError intact for reporters.
    const healthy = options.tasks.filter(
      (task) => !this.checkErrors.has(task.id)
    );
    return Effect.map(
      planTasks({
        cwd: this.runtime.cwd,
        includeConflicts: options.includeConflicts ?? false,
        profile: this.profile,
        quiet: this.runtime.quiet,
        statuses: this.statuses,
        tasks: healthy,
      }),
      (plan) => {
        if (healthy.length === options.tasks.length) {
          return plan;
        }
        const byId = new Map(
          plan.entries.map((entry) => [entry.task.id, entry] as const)
        );
        const entries = options.tasks.flatMap((task) => {
          const detail = this.checkErrors.get(task.id);
          if (detail !== undefined) {
            return [
              {
                checkError: detail,
                checkMs: 0,
                diffs: [],
                dryRunMs: 0,
                skipped: false,
                status: this.statuses.get(task.id) ?? 'conflict',
                task,
              },
            ];
          }
          const entry = byId.get(task.id);
          return entry === undefined ? [] : [entry];
        });
        return { dependencies: plan.dependencies, entries, files: plan.files };
      }
    );
  }

  execute(
    plan: ApplyPlan
  ): Effect.Effect<ApplyResult, BackupError, DepsInstaller | ProcessRunner> {
    return executePlan({
      cwd: this.runtime.cwd,
      plan,
      profile: this.profile,
      quiet: this.runtime.quiet,
    });
  }

  /** Shape an executed plan result into a reportable outcome. */
  outcomeFor(
    result: ApplyResult,
    options: SessionOutcomeOptions = {}
  ): SessionOutcome {
    const checkErrors = options.includeCheckErrors
      ? [...this.checkErrors]
          .filter(([taskId]) =>
            result.errors.every(
              (error) => !(error === taskId || error.startsWith(`${taskId}:`))
            )
          )
          .map(([taskId, detail]) => `Failed to check ${taskId}: ${detail}`)
      : [];
    const errors = [...checkErrors, ...result.errors];
    return {
      applied: result.applied,
      applyTiming: result.timing,
      diffs: [],
      errors,
      kind: 'apply',
      ok: errors.length === 0,
      recordTiming: options.recordTiming === true,
      skipped: options.skipped ?? result.skipped,
      taskId: options.taskId,
      taskStatus: options.taskStatus,
      timing: this.timing,
    };
  }

  dryRun(
    tasks: Array<Task>
  ): Effect.Effect<
    SessionOutcome,
    TaskError | BackupError,
    DepsInstaller | ProcessRunner
  > {
    return Effect.map(this.plan({ includeConflicts: true, tasks }), (plan) =>
      buildDryRunOutcome(plan, this.timing)
    );
  }

  apply(
    tasks: Array<Task>,
    options: SessionApplyOptions = {}
  ): Effect.Effect<
    SessionOutcome,
    TaskError | BackupError,
    DepsInstaller | ProcessRunner
  > {
    return Effect.flatMap(
      this.plan({
        includeConflicts: options.includeConflicts,
        tasks,
      }),
      (plan) =>
        Effect.map(this.execute(plan), (result) =>
          this.outcomeFor(result, options)
        )
    );
  }

  /** Informational outcome with no writes (skip, not-applicable, no-op). */
  empty(message: string, details: SessionIdleDetails = {}): SessionOutcome {
    return this.buildIdleOutcome('empty', message, details);
  }

  /** Failure outcome with no writes (conflict, missing task, check error). */
  blocked(message: string, details: SessionIdleDetails = {}): SessionOutcome {
    return this.buildIdleOutcome('blocked', message, details);
  }

  cancelled(): SessionOutcome {
    return this.buildIdleOutcome('cancelled', 'Cancelled');
  }

  /** Report an outcome and fail the process when it reports errors. */
  reportOutcome(outcome: SessionOutcome): void {
    reportSessionOutcome(outcome, this.runtime);
    if (!outcome.ok) {
      process.exitCode = 1;
    }
  }

  private buildIdleOutcome(
    kind: 'blocked' | 'cancelled' | 'empty',
    message: string,
    details: SessionIdleDetails = {}
  ): SessionOutcome {
    const errors = details.errors ?? (kind === 'blocked' ? [message] : []);
    return {
      applied: 0,
      diffs: [],
      errors,
      hint: details.hint,
      kind,
      message,
      ok: kind !== 'blocked',
      skipped: 0,
      taskId: details.taskId,
      taskStatus: details.taskStatus,
      timing: this.timing,
    };
  }
}

/**
 * Open a session for a command: the runtime (see `openRuntime`), then task
 * discovery and status resolution. Returns null after a reported preflight
 * failure.
 */
export function openSession(
  args: RuntimeArgs,
  options: SessionOpenOptions = {}
): Effect.Effect<CommandSession | null, TaskError, ProcessRunner> {
  return Effect.gen(function* () {
    const runtime = yield* openRuntime(args, options);
    return runtime
      ? yield* CommandSession.resolve(runtime, options.orderTasks)
      : null;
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
