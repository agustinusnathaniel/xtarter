import fs from 'node:fs';
import path from 'node:path';
import type { DiagnosticCheck } from '@xtarterize/core';
import {
  describeCause,
  logError,
  logSuccess,
  pc,
  runDiagnostics,
} from '@xtarterize/core';
import { Effect } from 'effect';

import { cliCommand } from '@/commands/command.js';
import type { CommandSession } from '@/session.js';
import { openSession } from '@/session.js';
import { formatCheckAnnotations } from '@/ui/annotations.js';
import { generateBadgeSvg } from '@/ui/badge.js';
import {
  computeCheckOk,
  countCheckSummary,
  formatCheckResult,
} from '@/ui/json-formatter.js';
import { reportCommandFailure } from '@/ui/reporter.js';
import { reportArgs } from '@/utils/args.js';
import { diagnosticIcon, formatTaskRow } from '@/utils/display.js';
import { printTiming } from '@/utils/timing-display.js';

export const checkCommand = cliCommand({
  args: {
    annotations: {
      description:
        'Emit GitHub Actions workflow command annotations (auto-enabled in CI)',
      type: 'boolean',
    },
    badge: {
      description:
        'Generate conformance badge SVG (provide output path, or - for stdout)',
      type: 'string',
    },
    ...reportArgs,
  },
  description: 'Audit current conformance status',
  name: 'check',
  program: (args) =>
    Effect.gen(function* () {
      const session = yield* openSession(args);
      if (!session) {
        return;
      }
      const { runtime, tasks } = session;
      const { groups } = yield* runDiagnostics(runtime.cwd, {
        groups: ['tools', 'configuration'],
      });
      const diagnostics = groups.flatMap((group) => group.checks);
      const summary = countCheckSummary(tasks);
      if (!computeCheckOk(summary, diagnostics)) {
        process.exitCode = 1;
      }
      if (args.annotations || process.env.GITHUB_ACTIONS === 'true') {
        const annotations = formatCheckAnnotations(tasks, diagnostics);
        if (annotations) {
          process.stderr.write(`${annotations}\n`);
        }
      }
      if (args.badge) {
        const { badge } = args;
        const svg = generateBadgeSvg(summary);
        if (!writeBadge(badge, svg, runtime.format === 'json')) {
          return;
        }
      }
      renderCheckSummary({
        auditStream: args.badge === '-' ? process.stderr : process.stdout,
        diagnostics,
        session,
        summary,
      });
    }),
});

/** An unreadable path counts as a file, so the write reports the error. */
function isDirectory(target: string): boolean {
  try {
    return fs.statSync(target).isDirectory();
  } catch {
    return false;
  }
}

/**
 * Write the badge to a file, or a standard stream for `-`. Synchronous, so an
 * interrupt cannot land between the badge and the summary.
 */
function writeBadge(badge: string, svg: string, jsonMode: boolean): boolean {
  if (badge === '-') {
    if (jsonMode) {
      process.stderr.write(`${svg}\n`);
    } else {
      process.stdout.write(svg);
    }
    return true;
  }
  const badgePath = isDirectory(badge)
    ? path.join(badge, 'conformance.svg')
    : badge;
  try {
    fs.writeFileSync(badgePath, svg, 'utf-8');
  } catch (error) {
    const message = describeCause(error);
    reportCommandFailure(jsonMode, { badgePath, error: message }, () => {
      logError(`Failed to write badge to ${badgePath}: ${message}`);
    });
    return false;
  }
  if (!jsonMode) {
    logSuccess(`Badge written to ${badgePath}`);
  }
  return true;
}

function renderCheckSummary(options: {
  auditStream: NodeJS.WriteStream;
  diagnostics: Array<DiagnosticCheck>;
  session: CommandSession;
  summary: { conformant: number; total: number };
}) {
  const { auditStream, diagnostics, session, summary } = options;
  const { runtime, tasks, timing } = session;
  if (runtime.format === 'json') {
    console.log(formatCheckResult({ diagnostics, tasks, timing }));
    return;
  }
  const score = `${summary.conformant}/${summary.total} conformant`;
  if (runtime.quiet) {
    auditStream.write(`${score}\n`);
    return;
  }
  auditStream.write(`\n${pc.bold('Conformance audit')}\n\n`);
  for (const entry of tasks) {
    auditStream.write(`${formatTaskRow(entry, true)}\n`);
  }
  auditStream.write(`\n${pc.bold(score)}\n`);
  if (diagnostics.length > 0) {
    auditStream.write(`\n${pc.bold('Diagnostics')}\n\n`);
    for (const check of diagnostics) {
      auditStream.write(`  ${diagnosticIcon(check.status)} ${check.message}\n`);
    }
  }
  auditStream.write('\n');
  printTiming(timing, undefined, {
    write: (line) => auditStream.write(`${line}\n`),
  });
}
