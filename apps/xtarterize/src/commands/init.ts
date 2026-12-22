import type { Task } from '@xtarterize/core';
import { scoreTasks } from '@xtarterize/core';
import { Effect } from 'effect';

import { cliCommand } from '@/commands/command.js';
import type { RunCommandArgs } from '@/commands/run-command.js';
import { runCommand } from '@/commands/run-command.js';
import type { CliError, CliServices } from '@/runtime.js';
import { reportCommandFailure } from '@/ui/reporter.js';
import { sharedRunArgs } from '@/utils/args.js';
import type { RuntimeContext } from '@/utils/runtime.js';
import { wantsJsonMode } from '@/utils/runtime.js';
import { parseThreshold } from '@/utils/threshold.js';

export type InitCommandArgs = RunCommandArgs & {
  compose?: string;
  threshold?: string;
};

function orderTasksByCompose(
  tasks: Array<Task>,
  compose: { minScore: number; query: string },
  runtime: RuntimeContext
): Array<Task> {
  const { minScore, query } = compose;
  const scored = scoreTasks(tasks, query, { minScore });
  const rankedIds = new Map(
    scored.map((result, index) => [result.taskId, index])
  );
  const ordered = [...tasks].sort((a, b) => {
    const aScore = rankedIds.get(a.id) ?? Number.POSITIVE_INFINITY;
    const bScore = rankedIds.get(b.id) ?? Number.POSITIVE_INFINITY;
    return aScore - bScore;
  });

  if (!runtime.quiet) {
    console.log('');
    console.log(`Composing plan for: "${query}"`);
    if (scored.length > 0) {
      const topTask = scored[0].task;
      console.log(
        `Best match: ${topTask.label} (${(scored[0].relevance * 100).toFixed(0)}% relevance)`
      );
    }
    console.log(`Tasks ranked by relevance across ${scored.length} matches`);
  }

  return ordered;
}

/** The `init` run pipeline as one program (open, compose, select, apply). */
export function initProgram(
  args: InitCommandArgs
): Effect.Effect<void, CliError, CliServices> {
  return Effect.gen(function* () {
    const { compose } = args;
    const minScore = parseThreshold(compose ? args.threshold : undefined);
    if (typeof minScore === 'object') {
      const { error } = minScore;
      reportCommandFailure(wantsJsonMode(args), { error }, () =>
        console.error(error)
      );
      return;
    }
    yield* runCommand(args, {
      actionableStatuses: ['new', 'patch', 'conflict'],
      emptyMessage: 'Project is already fully conformant!',
      orderTasks: (tasks, runtime) =>
        compose
          ? orderTasksByCompose(tasks, { minScore, query: compose }, runtime)
          : tasks,
    });
  });
}

export const initCommand = cliCommand({
  args: {
    ...sharedRunArgs,
    compose: {
      description:
        'Natural language query to compose a targeted task plan (e.g. "strict TypeScript with CI")',
      type: 'string',
    },
    threshold: {
      description: 'Minimum relevance score 0-1 for compose (default: 0.1)',
      type: 'string',
    },
  },
  description: 'Initialize xtarterize conformance for a project',
  name: 'init',
  program: initProgram,
});
