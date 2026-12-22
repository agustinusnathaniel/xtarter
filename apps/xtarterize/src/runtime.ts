import type { BackupError, TaskError } from '@xtarterize/core';
import {
  DepsInstaller,
  failureDetail,
  logError,
  ProcessRunner,
} from '@xtarterize/core';
import { Cause, Effect, Exit, Layer } from 'effect';

import type { DisplayFormat } from '@/ui/output.js';
import { reportCancelled, reportFailure } from '@/ui/output.js';
import type { PromptError } from '@/ui/prompter.js';
import { Prompter } from '@/ui/prompter.js';

/** The production wiring for every CLI command program. */
export const AppLayer = Layer.mergeAll(
  DepsInstaller.layer,
  ProcessRunner.layer,
  Prompter.layer
);

/** Error channel shared by every CLI command program. */
export type CliError = TaskError | BackupError | PromptError;

/** Services every CLI command program may require at the edge. */
export type CliServices = DepsInstaller | ProcessRunner | Prompter;

const cliAbortController = new AbortController();

/** Abort the in-flight command program (SIGINT/SIGTERM). */
export function abortCliProgram(): void {
  cliAbortController.abort();
}

/**
 * The single runtime edge: run one command program with the app layer and
 * render any non-interrupt failure exactly once.
 *
 * A failed program resolves to `undefined` after setting `process.exitCode`;
 * callers must treat that as a stop signal. Interrupt-only exits keep the
 * process exit code at 0 (Ctrl+C behavior).
 */
export async function runCliProgram<A, E>(
  program: Effect.Effect<A, E, CliServices>,
  options: { format?: DisplayFormat; signal?: AbortSignal } = {}
): Promise<A | undefined> {
  const { format = 'terminal' } = options;
  const exit = await Effect.runPromiseExit(Effect.provide(program, AppLayer), {
    signal: options.signal ?? cliAbortController.signal,
  });
  if (Exit.isSuccess(exit)) {
    return exit.value;
  }
  if (Cause.hasInterruptsOnly(exit.cause)) {
    // The terminal stays silent: the user just pressed Ctrl+C.
    if (format === 'json') {
      reportCancelled(format);
    }
    process.exitCode = 0;
    return undefined;
  }
  const detail = failureDetail(exit.cause);
  // Logged to stderr in both formats, so JSON runs keep a readable trace.
  logError(detail);
  reportFailure(format, { error: detail }, () => undefined);
  return undefined;
}
