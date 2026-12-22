import type { ResolvedTask, Task } from '@xtarterize/core';
import { logInfo, resolveFailureMessage, statusTag } from '@xtarterize/core';
import { Effect } from 'effect';

import type { RunCommandArgs } from '@/commands/run-command.js';
import type { CliError, CliServices } from '@/runtime.js';
import type { CommandSession } from '@/session.js';
import { displayDiffs } from '@/ui/diff-display.js';
import { mergeFileDiffs } from '@/ui/merge-file-diffs.js';
import { reportCancelled } from '@/ui/output.js';
import { Prompter } from '@/ui/prompter.js';
import { refineTaskChoices } from '@/ui/task-choices.js';

/** Narrow, preview, and confirm the task; `null` when it should not apply. */
function confirmTask(
  session: CommandSession,
  resolved: ResolvedTask
): Effect.Effect<Task | null, CliError, CliServices> {
  return Effect.gen(function* () {
    const { profile, runtime } = session;
    const refined = yield* refineTaskChoices(
      [resolved.task],
      runtime.cwd,
      profile
    );
    if (refined === null) {
      reportCancelled(session.runtime.format);
      return null;
    }
    const [task] = refined;
    if (task === undefined) {
      return null;
    }
    const preview =
      task === resolved.task ? [resolved] : yield* session.resolve([task]);
    displayDiffs(mergeFileDiffs(preview.flatMap((entry) => entry.diffs)));

    const prompter = yield* Prompter;
    const proceed = yield* prompter.confirm({ message: 'Apply this change?' });
    if (proceed === null) {
      reportCancelled(session.runtime.format);
    }
    return proceed ? task : null;
  });
}

/** `add <taskId>`: find the task, confirm it, and apply it. */
export function runSingleTask(
  session: CommandSession,
  taskId: string,
  args: RunCommandArgs
): Effect.Effect<void, CliError, CliServices> {
  return Effect.gen(function* () {
    const { allTasks, profile, runtime } = session;

    const named = allTasks.find((entry) => entry.id === taskId);
    if (!named) {
      session.reportIdle('blocked', `Task "${taskId}" not found`, { taskId });
      if (runtime.format !== 'json') {
        logInfo('Available tasks:');
        for (const { id } of allTasks) {
          console.log(`  ${id}`);
        }
      }
      return;
    }
    if (!named.applicable(profile)) {
      session.reportIdle(
        'empty',
        `Task "${taskId}" is not applicable for this project`,
        { taskId, taskStatus: 'not-applicable' }
      );
      return;
    }

    // An applicable task can be missing from the session: its monorepo scope
    // excludes it from bulk runs, but naming it is an explicit request.
    const resolved =
      session.tasks.find((entry) => entry.task.id === taskId) ??
      (yield* session.resolve([named]))[0];
    if (resolved.error !== undefined) {
      session.reportIdle('blocked', resolveFailureMessage(resolved), {
        taskId,
      });
      return;
    }

    const { status } = resolved;
    if (!runtime.quiet) {
      console.log(`${statusTag(status)} ${taskId}`);
    }
    if (status === 'skip') {
      session.reportIdle('empty', 'Already conformant', {
        taskId,
        taskStatus: status,
      });
      return;
    }
    if (status === 'conflict' && !args.includeConflicts) {
      session.reportIdle(
        'blocked',
        `Task "${taskId}" conflicts with existing configuration and was not applied`,
        {
          hint: 'Resolve the conflict manually, then re-run to apply.',
          taskId,
          taskStatus: status,
        }
      );
      return;
    }

    const task = runtime.quiet ? named : yield* confirmTask(session, resolved);
    if (task === null) {
      return;
    }
    const outcome = yield* session.apply([task], {
      includeConflicts: args.includeConflicts,
      recordTiming: args.timing,
    });
    session.reportOutcome({ ...outcome, taskId, taskStatus: status });
  });
}
