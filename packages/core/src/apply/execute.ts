import { spinner } from '@clack/prompts';
import { Cause, Effect, Exit } from 'effect';

import type { TaskServices } from '@/_base.js';
import type { ApplyPlan, ApplyPlanEntry } from '@/apply/plan.js';
import { isRunnable } from '@/apply/plan.js';
import { backupFile, toBackupError, writeRunManifest } from '@/backup.js';
import type { ProjectProfile } from '@/detect.js';
import { ensureXtarterizeGitignore } from '@/ensure-gitignore.js';
import type { BackupError } from '@/errors.js';
import { failureDetail, resolveFailureMessage } from '@/resolve.js';
import { DepsInstaller } from '@/services/deps-installer.js';
import { toTaskEffect } from '@/task-effect.js';
import type { ApplyTiming, TaskTiming } from '@/timing.js';
import { logError, pc } from '@/utils/logger.js';
import { statusTag } from '@/utils/tags.js';

export interface ApplyResult {
  applied: number;
  errors: Array<string>;
  skipped: number;
  timing: ApplyTiming;
}

export interface ExecutePlanOptions {
  cwd: string;
  plan: ApplyPlan;
  profile: ProjectProfile;
  quiet?: boolean;
}

type SpinnerInstance = ReturnType<typeof spinner> | null;

function toTaskTiming(entry: ApplyPlanEntry): TaskTiming {
  return {
    checkMs: entry.resolveMs,
    id: entry.task.id,
    label: entry.task.label,
  };
}

function liftBackup<A>(
  path: string,
  run: () => Promise<A>
): Effect.Effect<A, BackupError> {
  return Effect.tryPromise({
    catch: (cause) => toBackupError(cause, path),
    try: run,
  });
}

/**
 * Back up what the run writes. The backups go in `.xtarterize/`, so this is
 * also where it gets ignored (ADR 047): first, so that undoing a run that
 * edits `.gitignore` keeps the entry.
 */
function backupPlanFiles(
  cwd: string,
  files: Array<string>
): Effect.Effect<void, BackupError> {
  return Effect.gen(function* () {
    if (files.length === 0) {
      return;
    }
    yield* Effect.promise(() => ensureXtarterizeGitignore(cwd));
    for (const filepath of files) {
      yield* liftBackup(filepath, () => backupFile(cwd, filepath));
    }
    yield* liftBackup('run-manifest', () => writeRunManifest(cwd, files));
  });
}

function installPlanDependencies(options: {
  cwd: string;
  dependencies: ApplyPlan['dependencies'];
  quiet: boolean;
}): Effect.Effect<Array<string>, never, DepsInstaller> {
  const { cwd, dependencies, quiet } = options;
  return Effect.gen(function* () {
    if (dependencies.length === 0) {
      return [];
    }
    const installer = yield* DepsInstaller;
    const exit = yield* Effect.exit(
      installer.install(cwd, dependencies, { silent: quiet })
    );
    if (Exit.isSuccess(exit)) {
      return [];
    }
    if (Cause.hasInterruptsOnly(exit.cause)) {
      return yield* Effect.interrupt;
    }
    return [
      `Failed to batch-install dependencies: ${failureDetail(exit.cause)}`,
    ];
  });
}

function applyPendingEntries(options: {
  cwd: string;
  entries: Array<ApplyPlanEntry>;
  profile: ProjectProfile;
  spinnerInstance: SpinnerInstance;
}): Effect.Effect<
  { applied: number; errors: Array<string>; timings: Array<TaskTiming> },
  never,
  TaskServices
> {
  const { cwd, entries, profile, spinnerInstance } = options;
  return Effect.gen(function* () {
    let applied = 0;
    const errors: Array<string> = [];
    const timings: Array<TaskTiming> = [];

    for (const entry of entries) {
      const taskApplyStart = performance.now();
      yield* Effect.sync(() =>
        spinnerInstance?.start(`Applying ${entry.task.label}`)
      );
      const exit = yield* Effect.exit(
        toTaskEffect(entry.task.id, () => entry.task.apply(cwd, profile))
      );
      if (Exit.isSuccess(exit)) {
        timings.push({
          ...toTaskTiming(entry),
          applyMs: performance.now() - taskApplyStart,
        });
        applied += 1;
        yield* Effect.sync(() =>
          spinnerInstance?.stop(
            `${statusTag(entry.status)} ${entry.task.label}`
          )
        );
        continue;
      }
      if (Cause.hasInterruptsOnly(exit.cause)) {
        yield* Effect.sync(() => spinnerInstance?.stop());
        return yield* Effect.interrupt;
      }
      const message = failureDetail(exit.cause);
      timings.push(toTaskTiming(entry));
      errors.push(`${entry.task.id}: ${message}`);
      yield* Effect.sync(() => {
        if (spinnerInstance) {
          spinnerInstance.stop(
            `${pc.red('✗')} ${entry.task.label} - ${message}`
          );
        } else {
          logError(`Failed to apply ${entry.task.id}: ${message}`);
        }
      });
    }

    return { applied, errors, timings };
  });
}

export function executePlan(
  options: ExecutePlanOptions
): Effect.Effect<ApplyResult, BackupError, DepsInstaller | TaskServices> {
  const { cwd, plan, profile, quiet = false } = options;
  return Effect.acquireUseRelease(
    Effect.sync(() => (quiet ? null : spinner())),
    (spinnerInstance) =>
      Effect.gen(function* () {
        const applyStart = performance.now();
        const skipped = plan.entries.filter((entry) => entry.skipped);
        const errors = plan.entries
          .filter((entry) => entry.error !== undefined)
          .map(resolveFailureMessage);

        yield* backupPlanFiles(cwd, plan.files);
        errors.push(
          ...(yield* installPlanDependencies({
            cwd,
            dependencies: plan.dependencies,
            quiet,
          }))
        );

        const pending = yield* applyPendingEntries({
          cwd,
          entries: plan.entries.filter(isRunnable),
          profile,
          spinnerInstance,
        });
        errors.push(...pending.errors);

        if (!quiet) {
          console.log('');
        }
        return {
          applied: pending.applied,
          errors,
          skipped: skipped.length,
          timing: {
            applyMs: performance.now() - applyStart,
            tasks: [...skipped.map(toTaskTiming), ...pending.timings],
          },
        };
      }),
    (spinnerInstance) => Effect.sync(() => spinnerInstance?.stop())
  );
}
