import { logWarn } from '@xtarterize/core';
import { Effect } from 'effect';

import { runInteractive } from '@/commands/add/interactive.js';
import { runSingleTask } from '@/commands/add/single-task.js';
import { cliCommand } from '@/commands/command.js';
import type { RunCommandArgs } from '@/commands/run-command.js';
import { warnUnsupportedTools } from '@/commands/run-command.js';
import type { CliError, CliServices } from '@/runtime.js';
import { openSession } from '@/session.js';
import {
  ejectArg,
  includeConflictsArg,
  reportArgs,
  timingArg,
} from '@/utils/args.js';

export const addCommand = cliCommand({
  args: {
    all: {
      description:
        'Apply all applicable new and patch tasks without interaction',
      type: 'boolean',
    },
    ...reportArgs,
    eject: ejectArg,
    includeConflicts: includeConflictsArg,
    taskId: {
      description: 'Task ID (e.g., lint/biome). Omit to pick interactively.',
      required: false,
      type: 'positional',
    },
    timing: timingArg,
  },
  description: 'Add a specific task (or pick interactively)',
  name: 'add',
  program: addProgram,
});

export type AddCommandArgs = RunCommandArgs & {
  all?: boolean;
  taskId?: string;
};

/** The `add` command as one program: open once, then pick or apply tasks. */
export function addProgram(
  args: AddCommandArgs
): Effect.Effect<void, CliError, CliServices> {
  return Effect.gen(function* () {
    const session = yield* openSession(args);
    if (!session) {
      return;
    }

    if (!session.runtime.quiet) {
      warnUnsupportedTools(session.profile);
    }

    if (args.all && args.taskId) {
      logWarn(
        'Both --all and a task ID were specified. The task ID will be ignored.'
      );
    }

    yield* args.taskId && !args.all
      ? runSingleTask(session, args.taskId, args)
      : runInteractive(session, args);
  });
}
