import fs from 'node:fs/promises';
import path from 'node:path';
import type {
  DiagnosticCheck,
  ResolveTiming,
  Task,
  TaskStatus,
} from '@xtarterize/core';
import {
  logError,
  logSuccess,
  pc,
  runDiagnostics,
  statusTag,
} from '@xtarterize/core';

import { cliCommand } from '@/commands/command.js';
import { runCliProgram } from '@/runtime.js';
import { openSession } from '@/session.js';
import { formatCheckAnnotations } from '@/ui/annotations.js';
import { generateBadgeSvg } from '@/ui/badge.js';
import {
  computeCheckOk,
  countCheckSummary,
  formatCheckResult,
} from '@/ui/json-formatter.js';
import { reportCommandFailure } from '@/ui/reporter.js';
import { commonArgs, formatArgs } from '@/utils/args.js';
import { diagnosticIcon, taskStatusIcon } from '@/utils/display.js';
import type { RuntimeContext } from '@/utils/runtime.js';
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
    ...commonArgs,
    ...formatArgs,
  },
  description: 'Audit current conformance status',
  name: 'check',
  program: async (args) => {
    const session = await runCliProgram(openSession(args), {
      jsonMode: args.json === true || args.format === 'json',
    });
    if (!session) {
      return;
    }
    const diagnostics = await runCliProgram(
      runDiagnostics(session.runtime.cwd, {
        groups: ['tools', 'configuration'],
      }),
      { jsonMode: session.runtime.format === 'json' }
    );
    if (!diagnostics) {
      return;
    }
    const { groups } = diagnostics;
    const ctx = session.runtime;
    const { checkErrors, statuses, tasks, timing } = session;
    const badgeToStdout = args.badge === '-';
    const allDiagnostics = groups.flatMap((group) => group.checks);
    const { conformant, total } = countCheckSummary(tasks, statuses);
    if (!computeCheckOk({ conformant, total }, allDiagnostics)) {
      process.exitCode = 1;
    }
    emitAnnotations({
      annotations: Boolean(args.annotations),
      diagnostics: allDiagnostics,
      statuses,
      tasks,
    });
    const badgeWritten = await handleBadgeOutput({
      badge: args.badge,
      conformant,
      ctx,
      total,
    });
    if (!badgeWritten) {
      return;
    }
    renderCheckSummary({
      badgeToStdout,
      checkErrors,
      conformant,
      ctx,
      diagnostics: allDiagnostics,
      statuses,
      tasks,
      timing,
      total,
    });
  },
});

function emitAnnotations(options: {
  annotations: boolean;
  diagnostics: Array<DiagnosticCheck>;
  statuses: Map<string, TaskStatus>;
  tasks: Array<Task>;
}) {
  const { annotations, diagnostics, statuses, tasks } = options;
  const isGitHubActions = process.env.GITHUB_ACTIONS === 'true';
  if (!(annotations || isGitHubActions)) {
    return;
  }
  const annotationOutput = formatCheckAnnotations(tasks, statuses, diagnostics);
  if (annotationOutput) {
    process.stderr.write(`${annotationOutput}\n`);
  }
}

async function handleBadgeOutput(options: {
  badge: string | undefined;
  ctx: RuntimeContext;
  conformant: number;
  total: number;
}): Promise<boolean> {
  const { badge, ctx, conformant, total } = options;
  if (!badge) {
    return true;
  }
  const svg = generateBadgeSvg({ conformant, total });
  let badgePath = badge;
  if (badgePath === '-') {
    if (ctx.format === 'json') {
      process.stderr.write(`${svg}\n`);
    } else {
      process.stdout.write(svg);
    }
    return true;
  }
  const stat = await fs.stat(badgePath).catch(() => null);
  if (stat?.isDirectory()) {
    badgePath = path.join(badgePath, 'conformance.svg');
  }
  try {
    await fs.writeFile(badgePath, svg, 'utf-8');
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    reportCommandFailure(
      ctx.format === 'json',
      { badgePath, error: message },
      () => {
        logError(`Failed to write badge to ${badgePath}: ${message}`);
      }
    );
    return false;
  }
  if (ctx.format !== 'json') {
    logSuccess(`Badge written to ${badgePath}`);
  }
  return true;
}

function renderCheckSummary(options: {
  checkErrors: ReadonlyMap<string, string>;
  ctx: RuntimeContext;
  tasks: Array<Task>;
  statuses: Map<string, TaskStatus>;
  diagnostics: Array<DiagnosticCheck>;
  timing: ResolveTiming;
  conformant: number;
  total: number;
  badgeToStdout: boolean;
}) {
  const {
    checkErrors,
    ctx,
    tasks,
    statuses,
    diagnostics,
    timing,
    conformant,
    total,
    badgeToStdout,
  } = options;
  if (ctx.format === 'json') {
    console.log(
      formatCheckResult({ checkErrors, diagnostics, statuses, tasks, timing })
    );
    return;
  }
  const auditStream = badgeToStdout ? process.stderr : process.stdout;
  if (!ctx.quiet) {
    auditStream.write('\n');
    auditStream.write(`${pc.bold('Conformance audit')}\n\n`);
    for (const task of tasks) {
      const status = statuses.get(task.id) ?? 'new';
      const icon = taskStatusIcon(status, true);
      const checkError = checkErrors.get(task.id);
      auditStream.write(
        `  ${icon} ${task.label.padEnd(40)} ${pc.dim(task.id)} ${statusTag(status)}${checkError === undefined ? '' : ` ${pc.red('check failed')}`}\n`
      );
    }
    auditStream.write('\n');
    auditStream.write(`${pc.bold(`${conformant}/${total} conformant`)}\n`);
    if (diagnostics.length > 0) {
      auditStream.write(`\n${pc.bold('Diagnostics')}\n\n`);
      for (const check of diagnostics) {
        auditStream.write(
          `  ${diagnosticIcon(check.status)} ${check.message}\n`
        );
      }
    }
    auditStream.write('\n');
    printTiming(timing, undefined, {
      write: (line) => auditStream.write(`${line}\n`),
    });
    return;
  }
  auditStream.write(`${conformant}/${total} conformant\n`);
}
