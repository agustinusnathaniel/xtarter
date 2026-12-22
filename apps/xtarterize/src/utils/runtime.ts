import { isCI } from '@xtarterize/core';

import type { DisplayFormat } from '@/ui/diff-display.js';

export interface RuntimeArgs {
  _?: Array<string | number>;
  cwd?: string;
  eject?: boolean;
  format?: string;
  json?: boolean | string | number | Array<string>;
  quiet?: boolean | string | number | Array<string>;
}

export interface RuntimeContext {
  cwd: string;
  /** Create lint and format configs in the ejected form (ADR-043). */
  ejectLintConfigs?: boolean;
  format: DisplayFormat;
  quiet: boolean;
}

function resolveFormat(
  formatArg: string | undefined,
  jsonFlag: boolean
): DisplayFormat {
  if (formatArg === 'json' || jsonFlag) {
    return 'json';
  }
  return 'terminal';
}

export type FormatValidation = { error: string } | { format: DisplayFormat };

/**
 * Validate the raw `--format` flag value. Anything other than `terminal`,
 * `json`, or absent is rejected so typos never silently fall back to
 * terminal output. JSON mode is derived separately from `--json`, so this
 * only checks the flag itself.
 */
export function validateFormat(
  formatArg: string | undefined
): FormatValidation {
  if (
    formatArg === undefined ||
    formatArg === 'terminal' ||
    formatArg === 'json'
  ) {
    return { format: formatArg === 'json' ? 'json' : 'terminal' };
  }
  return {
    error: `Invalid --format "${formatArg}": expected "terminal" or "json"`,
  };
}

/**
 * Whether errors should be reported as JSON. An invalid `--format` value
 * counts as JSON, because the caller was asking for something other than the
 * terminal default. An explicit `--format terminal` does not.
 */
export function wantsJsonMode(args: RuntimeArgs): boolean {
  return (
    args.json === true ||
    (args.format !== undefined && args.format !== 'terminal')
  );
}

/**
 * Resolve the runtime context shared by every command. `quiet` is true when
 * the user passes `--quiet`, when JSON output is requested (`--json` or
 * `--format json`), or in CI.
 */
export function resolveRuntimeContext(args: RuntimeArgs): RuntimeContext {
  const format = resolveFormat(args.format, args.json === true);
  const quiet = args.quiet === true || isCI() || format === 'json';
  const cwd = typeof args.cwd === 'string' ? args.cwd : process.cwd();
  return { cwd, ejectLintConfigs: args.eject === true, format, quiet };
}
