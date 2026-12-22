import type { Task, TaskStatus } from '@xtarterize/core';
import { scoreTasks, tokenize } from '@xtarterize/core';
import { Effect } from 'effect';

import { cliCommand } from '@/commands/command.js';
import type { CliServices } from '@/runtime.js';
import type { CommandSession } from '@/session.js';
import { openSession } from '@/session.js';
import { queryPayload } from '@/ui/json-payloads.js';
import { reportFailure, reportResult } from '@/ui/output.js';
import { displayQueryResults } from '@/ui/query-display.js';
import { cwdArg, formatArg, jsonArg } from '@/utils/args.js';
import { parseThreshold } from '@/utils/threshold.js';

/** Parse `--limit`, or return the message to report. */
function parseLimit(value: string | undefined): number | { error: string } {
  if (value === undefined) {
    return 20;
  }
  const limit = Number.parseInt(value, 10);
  return Number.isNaN(limit) || limit < 1
    ? { error: `Invalid --limit "${value}": expected a positive integer` }
    : limit;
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
  program: (args) =>
    Effect.gen(function* () {
      const session = yield* openSession(args);
      if (!session) {
        return;
      }
      const { format } = session.runtime;
      const fail = (error: string, terminal = error) =>
        reportFailure(format, { error }, () => console.error(terminal));

      const { query } = args;
      if (!query) {
        fail(
          'Query required',
          'Query required. Usage: xtarterize query <QUERY>'
        );
        return;
      }
      const limit = parseLimit(args.limit);
      if (typeof limit === 'object') {
        fail(limit.error);
        return;
      }
      const threshold = parseThreshold(args.threshold);
      if (typeof threshold === 'object') {
        fail(threshold.error);
        return;
      }

      const results = scoreTasks(session.allTasks, query, {
        maxResults: limit,
        minScore: threshold,
      });
      const statuses = yield* resolveMatchedStatuses(
        session,
        results.map((result) => result.task)
      );

      const payload = queryPayload({ query, results, statuses });
      reportResult(format, payload, () => {
        if (results.length > 0) {
          const { packageManager } = session.profile;
          displayQueryResults({ packageManager, query, results, statuses });
          return;
        }
        const onlyCommonWords =
          tokenize(query).tokens.length === 0 && query.trim().length > 0;
        console.log(
          onlyCommonWords
            ? `Your query "${query}" consists entirely of common words. Try being more specific.`
            : `No tasks matched "${query}"`
        );
      });
    }),
});
