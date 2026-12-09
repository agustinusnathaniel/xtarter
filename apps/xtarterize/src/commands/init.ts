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
import { resolveRuntimeContext } from '@/utils/runtime.js';

interface ComposeArgs {
  compose?: string;
  threshold?: string;
}

export type InitCommandArgs = ComposeArgs & RunCommandArgs;

type ComposeThresholdResult = { error: string } | { threshold: number };

function resolveComposeThreshold(args: ComposeArgs): ComposeThresholdResult {
  if (args.threshold === undefined) {
    return { threshold: 0.1 };
  }
  const parsed = Number.parseFloat(String(args.threshold));
  if (Number.isNaN(parsed) || parsed < 0 || parsed > 1) {
    return {
      error: `Invalid --threshold "${args.threshold}": expected a number between 0 and 1`,
    };
  }
  return { threshold: parsed };
}

function composeThreshold(args: ComposeArgs): number {
  const resolved = resolveComposeThreshold(args);
  return 'threshold' in resolved ? resolved.threshold : 0.1;
}

function orderTasksByCompose(
  tasks: Array<Task>,
  args: ComposeArgs,
  runtime: RuntimeContext
): Array<Task> {
  if (!args.compose) {
    return tasks;
  }

  const composeQuery = String(args.compose);
  const scored = scoreTasks(tasks, composeQuery, {
    minScore: composeThreshold(args),
  });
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
    console.log(`Composing plan for: "${composeQuery}"`);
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
    if (args.compose && args.threshold !== undefined) {
      const validated = resolveComposeThreshold(args);
      if ('error' in validated) {
        const jsonMode = resolveRuntimeContext(args).format === 'json';
        yield* Effect.sync(() => {
          reportCommandFailure(jsonMode, { error: validated.error }, () => {
            console.error(validated.error);
          });
        });
        return;
      }
    }
    yield* runCommand(args, {
      actionableStatuses: ['new', 'patch', 'conflict'],
      confirmMessage: 'How would you like to proceed?',
      emptyMessage: 'Project is already fully conformant!',
      orderTasks: (tasks, runtime) => orderTasksByCompose(tasks, args, runtime),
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
