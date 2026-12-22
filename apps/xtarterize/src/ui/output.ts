import { logInfo } from '@xtarterize/core';

export type DisplayFormat = 'terminal' | 'json';

/** Every JSON result says whether the run succeeded and lists its errors. */
export interface JsonPayload {
  errors: Array<unknown>;
  ok: boolean;
  [key: string]: unknown;
}

/** The only place that writes JSON to stdout, one line per run. */
function writeJson(payload: JsonPayload): void {
  console.log(JSON.stringify(payload));
}

/**
 * Report how a command ended: the payload under `--json`, otherwise whatever
 * `renderTerminal` prints. A payload that is not `ok` fails the process.
 */
export function reportResult(
  format: DisplayFormat,
  payload: JsonPayload,
  renderTerminal: () => void
): void {
  if (format === 'json') {
    writeJson(payload);
  } else {
    renderTerminal();
  }
  if (!payload.ok) {
    process.exitCode = 1;
  }
}

/** Report a command that stopped on one error. */
export function reportFailure(
  format: DisplayFormat,
  failure: { [key: string]: unknown; error: string },
  renderTerminal: () => void
): void {
  reportResult(
    format,
    { ...failure, errors: [failure.error], ok: false },
    renderTerminal
  );
}

/** Report a run the user cancelled. This never fails the process. */
export function reportCancelled(format: DisplayFormat): void {
  if (format === 'json') {
    writeJson({ cancelled: true, errors: [], message: 'Cancelled', ok: false });
  } else {
    logInfo('Cancelled');
  }
}
