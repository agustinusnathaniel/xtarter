import type { PreflightError } from '@xtarterize/core';
import { logError, logInfo, logSuccess, pc } from '@xtarterize/core';

import type { SessionOutcome } from '@/session.js';
import type { DisplayFormat } from '@/ui/diff-display.js';
import { displayDiffs } from '@/ui/diff-display.js';
import { formatRunResult } from '@/ui/json-formatter.js';
import type { RuntimeContext } from '@/utils/runtime.js';
import { printTiming } from '@/utils/timing-display.js';

function reportJson(outcome: SessionOutcome): void {
  switch (outcome.kind) {
    case 'dry-run':
      displayDiffs(outcome.diffs, 'json', outcome.errors);
      return;
    case 'cancelled':
      console.log(
        JSON.stringify({
          cancelled: true,
          errors: [],
          message: outcome.message,
          ok: false,
        })
      );
      return;
    default:
      console.log(formatRunResult(outcome));
  }
}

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
    case 'cancelled':
      logInfo(outcome.message ?? '');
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
  if (runtime.format === 'json') {
    reportJson(outcome);
  } else {
    reportTerminal(outcome, runtime.quiet);
  }
}

/** Render a preflight failure as human text or a JSON failure payload. */
export function reportPreflightFailure(
  errors: Array<PreflightError>,
  format: DisplayFormat
): void {
  if (format === 'json') {
    console.log(JSON.stringify({ errors, ok: false }));
    return;
  }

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
}

/** Emit a command failure as JSON or terminal text and fail the process. */
export function reportCommandFailure(
  jsonMode: boolean,
  payload: Record<string, unknown>,
  logTerminal: () => void
): void {
  if (jsonMode) {
    const errors = Array.isArray(payload.errors)
      ? (payload.errors as Array<unknown>)
      : typeof payload.error === 'string'
        ? [payload.error]
        : [];
    console.log(JSON.stringify({ ...payload, errors, ok: false }));
  } else {
    logTerminal();
  }
  process.exitCode = 1;
}
