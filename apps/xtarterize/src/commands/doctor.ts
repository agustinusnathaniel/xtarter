import type { DiagnosticGroup } from '@xtarterize/core';
import { createSpinner, pc, runDiagnostics } from '@xtarterize/core';
import { Effect } from 'effect';

import { cliCommand } from '@/commands/command.js';
import { openRuntime } from '@/session.js';
import { formatDoctorResult } from '@/ui/json-formatter.js';
import { reportArgs } from '@/utils/args.js';
import { diagnosticIcon } from '@/utils/display.js';
import { printTiming } from '@/utils/timing-display.js';

export const doctorCommand = cliCommand({
  args: {
    ...reportArgs,
    verbose: {
      description: 'Show additional system information',
      type: 'boolean',
    },
  },
  description: 'Run environment and project diagnostics',
  name: 'doctor',
  program: (args) =>
    Effect.gen(function* () {
      // Doctor opts out of fail-fast: an invalid project still gets diagnosed
      // instead of exiting before the checks run.
      const runtime = yield* openRuntime(args, { allowInvalidProject: true });
      if (!runtime) {
        return;
      }
      const verbose = args.verbose === true;
      const s = createSpinner(runtime.quiet);
      s.start('Running diagnostics...');
      const start = performance.now();
      const { groups, summary } = yield* Effect.ensuring(
        runDiagnostics(runtime.cwd, { verbose }),
        Effect.sync(() => s.stop('Diagnostics complete'))
      );
      if (summary.fail > 0) {
        process.exitCode = 1;
      }
      if (runtime.format === 'json') {
        const checks = groups.flatMap((group) => group.checks);
        console.log(formatDoctorResult(checks, summary));
        return;
      }
      if (runtime.quiet && !verbose) {
        console.log(formatCounts(summary));
        return;
      }
      printDoctorSummary(groups, summary, performance.now() - start);
    }),
});

type DoctorSummary = Parameters<typeof formatDoctorResult>[1];

function formatCounts({ fail, pass, warn }: DoctorSummary): string {
  return `${pass} passed, ${warn} warnings, ${fail} failed`;
}

function printDoctorSummary(
  groups: Array<DiagnosticGroup>,
  summary: DoctorSummary,
  diagMs: number
) {
  console.log('');
  console.log(pc.bold('Project Diagnostics'));
  console.log('');
  for (const group of groups) {
    if (group.checks.length === 0) {
      continue;
    }
    console.log(`  ${pc.bold(group.title)}`);
    for (const check of group.checks) {
      console.log(`    ${diagnosticIcon(check.status)} ${check.message}`);
    }
    console.log('');
  }
  console.log(pc.bold(`${formatCounts(summary)} (${summary.total} checks)`));
  printTiming({ detectionMs: diagMs, resolutionMs: 0, resolutionSumMs: 0 });
}
