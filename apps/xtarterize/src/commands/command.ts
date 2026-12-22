import type { ArgsDef, ParsedArgs } from 'citty';
import { defineCommand } from 'citty';
import type { Effect } from 'effect';

import type { CliError, CliServices } from '@/runtime.js';
import { runCliProgram } from '@/runtime.js';
import type { RuntimeArgs } from '@/utils/runtime.js';
import { resolveFormat } from '@/utils/runtime.js';

interface CliCommandOptions<T extends ArgsDef> {
  args: T;
  description: string;
  name: string;
  program: (args: ParsedArgs<T>) => Effect.Effect<void, CliError, CliServices>;
}

/**
 * Thin citty wrapper for command programs: `defineCommand` owns parsing and
 * help, and `runCliProgram` owns the Effect runtime edge. Command-specific
 * policy stays in the program (ADR 030).
 */
export function cliCommand<const T extends ArgsDef>(
  options: CliCommandOptions<T>
) {
  const { args, description, name, program } = options;
  return defineCommand({
    args,
    meta: { description, name },
    run: async ({ args: parsed }) => {
      await runCliProgram(program(parsed), {
        format: resolveFormat(parsed as RuntimeArgs),
      });
    },
  });
}
