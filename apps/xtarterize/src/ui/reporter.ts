import type { PreflightError } from '@xtarterize/core';
import { logError, logInfo, logSuccess, pc } from '@xtarterize/core';

import type { SessionOutcome } from '@/session.js';
import { displayDiffs } from '@/ui/diff-display.js';
import { diffPayload, runPayload } from '@/ui/json-payloads.js';
import type { DisplayFormat } from '@/ui/output.js';
import { reportResult } from '@/ui/output.js';
import type { RuntimeContext } from '@/utils/runtime.js';
import { printTiming } from '@/utils/timing-display.js';

function reportTerminal(outcome: SessionOutcome, quiet: boolean): void {
  switch (outcome.kind) {
    case 'apply':
      console.log('');
      logSuccess(`Applied ${outcome.applied} tasks`);
      if (outcome.errors.length > 0) {
        logError(`${outcome.errors.length} errors`);
        for (const error of outcome.errors) {
          logError(`  - ${error}`);
        }
      }
      break;
    case 'dry-run':
      displayDiffs(outcome.diffs);
      break;
    case 'empty':
      logSuccess(outcome.message ?? '');
      break;
    case 'blocked':
      for (const error of outcome.errors) {
        logError(error);
      }
      if (outcome.hint) {
        logInfo(outcome.hint);
      }
      return;
  }
  if (!quiet) {
    printTiming(outcome.timing, outcome.applyTiming, {
      recordTiming: outcome.recordTiming,
    });
  }
}

/** Render a session outcome to the terminal or as a JSON payload. */
export function reportSessionOutcome(
  outcome: SessionOutcome,
  runtime: RuntimeContext
): void {
  if (outcome.kind === 'dry-run') {
    for (const error of outcome.errors) {
      logError(error);
    }
  }
  reportResult(
    runtime.format,
    outcome.kind === 'dry-run'
      ? diffPayload(outcome.diffs, outcome.errors)
      : runPayload(outcome),
    () => reportTerminal(outcome, runtime.quiet)
  );
}

/** Render a preflight failure as human text or a JSON failure payload. */
export function reportPreflightFailure(
  errors: Array<PreflightError>,
  format: DisplayFormat
): void {
  reportResult(format, { errors, ok: false }, () => {
    console.log('');
    console.log(`${pc.red('✖')} Preflight checks failed`);
    console.log('');
    for (const error of errors) {
      console.log(`${pc.red(`  ✗ ${error.message}`)}`);
      if (error.hint) {
        console.log(`  ${pc.dim(error.hint)}`);
      }
    }
    console.log('');
  });
}
