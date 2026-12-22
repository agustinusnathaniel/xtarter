import type { Task, TaskStatus } from '@xtarterize/core';
import { detectPackageManager, scoreTasks, tokenize } from '@xtarterize/core';
import { Effect } from 'effect';

import { cliCommand } from '@/commands/command.js';
import type { CliServices } from '@/runtime.js';
import { runCliProgram } from '@/runtime.js';
import type { CommandSession } from '@/session.js';
import { openSession } from '@/session.js';
import { formatQueryResult } from '@/ui/json-formatter.js';
import { displayQueryResults } from '@/ui/query-display.js';
import { reportCommandFailure } from '@/ui/reporter.js';
import { cwdArg, formatArg, jsonArg } from '@/utils/args.js';

interface QueryLimits {
  limit: number;
  threshold: number;
}

type QueryLimitsResult = { error: string } | { limits: QueryLimits };

function resolveQueryLimits(args: {
  limit?: string;
  threshold?: string;
}): QueryLimitsResult {
  let limit = 20;
  if (args.limit !== undefined) {
    const parsed = Number.parseInt(String(args.limit), 10);
    if (Number.isNaN(parsed) || parsed < 1) {
      return {
        error: `Invalid --limit "${args.limit}": expected a positive integer`,
      };
    }
    limit = parsed;
  }

  let threshold = 0.1;
  if (args.threshold !== undefined) {
    const parsed = Number.parseFloat(String(args.threshold));
    if (Number.isNaN(parsed) || parsed < 0 || parsed > 1) {
      return {
        error: `Invalid --threshold "${args.threshold}": expected a number between 0 and 1`,
      };
    }
    threshold = parsed;
  }

  return { limits: { limit, threshold } };
}

/** Statuses of the matched tasks, including ones outside this project's set. */
function resolveMatchedStatuses(
  session: CommandSession,
  matched: Array<Task>
): Effect.Effect<Map<string, TaskStatus>, never, CliServices> {
  const known = new Set(session.tasks.map((entry) => entry.task.id));
  return Effect.map(
    session.resolve(matched.filter((task) => !known.has(task.id))),
    (extra) =>
      new Map(
        [...session.tasks, ...extra].map(
          (entry) => [entry.task.id, entry.status] as const
        )
      )
  );
}

export const queryCommand = cliCommand({
  args: {
    cwd: cwdArg,
    format: formatArg,
    json: jsonArg,
    limit: {
      description: 'Maximum number of results (default: 20)',
      type: 'string',
    },
    query: {
      description:
        'Natural language query (e.g. "strict typescript", "ci with linting")',
      required: false,
      type: 'positional',
    },
    threshold: {
      description: 'Minimum relevance score 0-1 (default: 0.1)',
      type: 'string',
    },
  },
  description: 'Search tasks by natural language query',
  name: 'query',
  program: async (args) => {
    const session = await runCliProgram(openSession(args), {
      jsonMode: args.json === true || args.format === 'json',
    });
    if (!session) {
      return;
    }
    const ctx = session.runtime;

    const queryArg = args.query;
    if (!queryArg) {
      reportCommandFailure(
        ctx.format === 'json',
        { error: 'Query required' },
        () => {
          console.error('Query required. Usage: xtarterize query <QUERY>');
        }
      );
      return;
    }

    const validated = resolveQueryLimits(args);
    if ('error' in validated) {
      reportCommandFailure(
        ctx.format === 'json',
        { error: validated.error },
        () => {
          console.error(validated.error);
        }
      );
      return;
    }
    const limits = validated.limits;

    const queryStr = String(queryArg);
    const results = scoreTasks(session.allTasks, queryStr, {
      maxResults: limits.limit,
      minScore: limits.threshold,
    });
    const matchedTasks = results.map((result) => result.task);
    const statuses = await runCliProgram(
      resolveMatchedStatuses(session, matchedTasks),
      { jsonMode: ctx.format === 'json' }
    );
    if (!statuses) {
      return;
    }

    if (ctx.format === 'json') {
      console.log(formatQueryResult({ query: queryStr, results, statuses }));
      return;
    }

    if (results.length === 0) {
      const { tokens } = tokenize(queryStr);
      if (tokens.length === 0 && queryStr.trim().length > 0) {
        console.log(
          `Your query "${queryStr}" consists entirely of common words. Try being more specific.`
        );
      } else {
        console.log(`No tasks matched "${queryStr}"`);
      }
      return;
    }

    const pm = await detectPackageManager(ctx.cwd);
    displayQueryResults({
      packageManager: pm,
      query: queryStr,
      results,
      statuses,
    });
  },
});
