import type { ResolvedTask, Task } from '@xtarterize/core';
import { logInfo, resolveFailureMessage, statusTag } from '@xtarterize/core';
import { Effect } from 'effect';

import type { RunSingleTaskOptions } from '@/commands/add/types.js';
import type { CliError, CliServices } from '@/runtime.js';
import type { CommandSession, SessionTaskOutcome } from '@/session.js';
import { displayDiffs } from '@/ui/diff-display.js';
import { mergeFileDiffs } from '@/ui/merge-file-diffs.js';
import type { PromptError } from '@/ui/prompter.js';
import { Prompter } from '@/ui/prompter.js';
import { refineTaskChoices } from '@/ui/task-choices.js';

function reportMissingTask(options: {
  allTasks: Array<Task>;
  jsonMode: boolean;
  session: CommandSession;
  taskId: string;
}): void {
  const { allTasks, jsonMode, session, taskId } = options;
  const message = `Task "${taskId}" not found`;
  session.reportOutcome(session.blocked(message, { taskId }));
  if (!jsonMode) {
    logInfo('Available tasks:');
    for (const task of allTasks) {
      console.log(`  ${task.id}`);
    }
  }
}

function reportNotApplicable(session: CommandSession, taskId: string): void {
  session.reportOutcome(
    session.empty(`Task "${taskId}" is not applicable for this project`, {
      taskId,
      taskStatus: 'not-applicable',
    })
  );
}

function reportCheckError(session: CommandSession, failed: ResolvedTask): void {
  session.reportOutcome(
    session.blocked(resolveFailureMessage(failed), { taskId: failed.task.id })
  );
}

function reportSkip(
  session: CommandSession,
  taskId: string,
  status: SessionTaskOutcome
): void {
  session.reportOutcome(
    session.empty('Already conformant', { taskId, taskStatus: status })
  );
}

function reportConflict(session: CommandSession, taskId: string): void {
  session.reportOutcome(
    session.blocked(
      `Task "${taskId}" conflicts with existing configuration and was not applied`,
      {
        hint: 'Resolve the conflict manually, then re-run to apply.',
        taskId,
        taskStatus: 'conflict',
      }
    )
  );
}

function confirmApply(): Effect.Effect<boolean | null, PromptError, Prompter> {
  return Effect.flatMap(Prompter, (prompter) =>
    prompter.confirm({ message: 'Apply this change?' })
  );
}

function executeTask(options: {
  includeConflicts: boolean;
  recordTiming: boolean;
  resolved: ResolvedTask;
  session: CommandSession;
}): Effect.Effect<void, CliError, CliServices> {
  return Effect.gen(function* () {
    const { includeConflicts, recordTiming, resolved, session } = options;
    const { profile, runtime } = session;

    let { task } = resolved;
    if (!runtime.quiet) {
      const refined = yield* refineTaskChoices([task], runtime.cwd, profile);
      if (refined === null) {
        session.reportOutcome(session.cancelled());
        return;
      }
      const [first] = refined;
      if (first === undefined) {
        return;
      }
      const preview =
        first === task ? [resolved] : yield* session.resolve([first]);
      task = first;

      // Plan diffs are raw before/after pairs; merging adds the stats and
      // hunks the preview renders, matching `diff` and `--dry-run`.
      displayDiffs(
        mergeFileDiffs(preview.flatMap((entry) => entry.diffs)),
        runtime.format
      );
      const proceed = yield* confirmApply();
      if (proceed === null) {
        session.reportOutcome(session.cancelled());
        return;
      }
      if (!proceed) {
        return;
      }
    }

    session.reportOutcome(
      yield* session.apply([task], {
        includeConflicts,
        recordTiming,
        taskId: task.id,
        taskStatus: resolved.status,
      })
    );
  });
}

/** Add one named task as one program: plan, confirm, execute. */
export function runSingleTask(
  options: RunSingleTaskOptions
): Effect.Effect<void, CliError, CliServices> {
  return Effect.gen(function* () {
    const { includeConflicts, recordTiming, session, taskId } = options;
    const { allTasks, runtime } = session;
    const jsonMode = runtime.format === 'json';

    const task = allTasks.find((entry) => entry.id === taskId);
    if (!task) {
      reportMissingTask({ allTasks, jsonMode, session, taskId });
      return;
    }

    if (!task.applicable(session.profile)) {
      reportNotApplicable(session, taskId);
      return;
    }

    // An applicable task can be missing from the session: its monorepo scope
    // excludes it from bulk runs, but naming it is an explicit request.
    const resolved =
      session.tasks.find((entry) => entry.task.id === taskId) ??
      (yield* session.resolve([task]))[0];
    if (resolved.error !== undefined) {
      reportCheckError(session, resolved);
      return;
    }

    const { status } = resolved;
    if (!runtime.quiet) {
      console.log(`${statusTag(status)} ${task.id}`);
    }

    if (status === 'skip') {
      reportSkip(session, taskId, status);
      return;
    }
    if (status === 'conflict' && !includeConflicts) {
      reportConflict(session, taskId);
      return;
    }

    yield* executeTask({
      includeConflicts,
      recordTiming,
      resolved,
      session,
    });
  });
}
