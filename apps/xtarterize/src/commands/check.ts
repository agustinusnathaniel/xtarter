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
import { checkPayload } from '@/ui/json-payloads.js';
import type { DisplayFormat } from '@/ui/output.js';
import { reportFailure, reportResult } from '@/ui/output.js';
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
      const { runtime, tasks, timing } = session;
      const { groups } = yield* runDiagnostics(runtime.cwd, {
        groups: ['tools', 'configuration'],
      });
      const diagnostics = groups.flatMap((group) => group.checks);
      const payload = checkPayload({ diagnostics, tasks, timing });
      if (args.annotations || process.env.GITHUB_ACTIONS === 'true') {
        const annotations = formatCheckAnnotations(tasks, diagnostics);
        if (annotations) {
          process.stderr.write(`${annotations}\n`);
        }
      }
      const { badge } = args;
      if (badge) {
        const svg = generateBadgeSvg(payload.summary);
        if (!writeBadge(badge, svg, runtime.format)) {
          return;
        }
      }
      reportResult(runtime.format, payload, () =>
        printAudit({
          diagnostics,
          session,
          stream: badge === '-' ? process.stderr : process.stdout,
          summary: payload.summary,
        })
      );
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
function writeBadge(
  badge: string,
  svg: string,
  format: DisplayFormat
): boolean {
  if (badge === '-') {
    if (format === 'json') {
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
    reportFailure(format, { badgePath, error: message }, () => {
      logError(`Failed to write badge to ${badgePath}: ${message}`);
    });
    return false;
  }
  if (format === 'terminal') {
    logSuccess(`Badge written to ${badgePath}`);
  }
  return true;
}

function printAudit(options: {
  diagnostics: Array<DiagnosticCheck>;
  session: CommandSession;
  stream: NodeJS.WriteStream;
  summary: { conformant: number; total: number };
}) {
  const { diagnostics, session, stream, summary } = options;
  const { runtime, tasks, timing } = session;
  const score = `${summary.conformant}/${summary.total} conformant`;
  if (runtime.quiet) {
    stream.write(`${score}\n`);
    return;
  }
  stream.write(`\n${pc.bold('Conformance audit')}\n\n`);
  for (const entry of tasks) {
    stream.write(`${formatTaskRow(entry, true)}\n`);
  }
  stream.write(`\n${pc.bold(score)}\n`);
  if (diagnostics.length > 0) {
    stream.write(`\n${pc.bold('Diagnostics')}\n\n`);
    for (const check of diagnostics) {
      stream.write(`  ${diagnosticIcon(check.status)} ${check.message}\n`);
    }
  }
  stream.write('\n');
  printTiming(timing, undefined, {
    write: (line) => stream.write(`${line}\n`),
  });
}
