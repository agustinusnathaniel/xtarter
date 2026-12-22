import type { DisplayFormat } from '@/ui/output.js';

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

/**
 * The output format the flags ask for. An invalid `--format` counts as JSON,
 * because the caller wanted something other than the terminal default, so
 * `validateFormat`'s error reaches it as JSON.
 */
export function resolveFormat({
  format,
  json,
}: Pick<RuntimeArgs, 'format' | 'json'>): DisplayFormat {
  const terminal = format === undefined || format === 'terminal';
  return json === true || !terminal ? 'json' : 'terminal';
}

/** The error to report for an unknown `--format`, so typos never pass. */
export function validateFormat(format: string | undefined): string | null {
  return format === undefined || format === 'terminal' || format === 'json'
    ? null
    : `Invalid --format "${format}": expected "terminal" or "json"`;
}

/** Clack's own check misses `CI=1`, which some CI systems and scripts set. */
function isCI(): boolean {
  return process.env.CI === 'true' || process.env.CI === '1';
}

/**
 * Resolve the runtime context shared by every command. `quiet` is true when
 * the user passes `--quiet`, when JSON output is requested (`--json` or
 * `--format json`), or in CI.
 */
export function resolveRuntimeContext(args: RuntimeArgs): RuntimeContext {
  const format = resolveFormat(args);
  const quiet = args.quiet === true || isCI() || format === 'json';
  const cwd = typeof args.cwd === 'string' ? args.cwd : process.cwd();
  return { cwd, ejectLintConfigs: args.eject === true, format, quiet };
}
