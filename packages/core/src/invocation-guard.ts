import type { CittyPlugin, Resolvable } from 'citty';
import { defineCittyPlugin } from 'citty';

import type { CliArgsDefinition } from '@/cli-args.js';
import { validateInvocation } from '@/cli-args.js';

/**
 * Loaders returning each subcommand's definition. Typed structurally - the
 * guard only reads `args` - because citty erases subcommand maps to
 * `CommandDef<any>`, which the linter forbids spelling out.
 */
type SubcommandLoaders = Record<string, () => Promise<{ args?: unknown }>>;

interface PluginContext {
  cmd: { args?: unknown };
  rawArgs: Array<string>;
}

interface InvocationGuardOptions {
  commandLabel: string;
  /**
   * When true, the first positional must be a known subcommand (the entry
   * command has no `run` of its own). When false, unrecognized positionals
   * belong to the entry command itself.
   */
  requireKnownSubcommand: boolean;
  /** Optional JSON-intent resolver. When it returns true for the raw args, issues are emitted as one sealed JSON envelope on stdout (mirroring xtarterize's reporter shape) and the human lines go to stderr. When unset/false, behavior is unchanged. */
  resolveJsonMode?: (rawArgs: Array<string>) => boolean;
  subcommands: SubcommandLoaders;
}

async function toArgsDefinition(argsDef: unknown): Promise<CliArgsDefinition> {
  const resolved =
    typeof argsDef === 'function'
      ? await (argsDef as () => unknown)()
      : argsDef;
  return (resolved ?? {}) as CliArgsDefinition;
}

/**
 * Fail fast on invalid invocations (unknown commands or options, with
 * suggestions) before citty dispatches them. Citty ignores undeclared
 * options and would run anyway, so the guard exits on stderr lines that
 * both humans and agents can act on.
 */
export function createInvocationGuard(
  options: InvocationGuardOptions
): Resolvable<CittyPlugin> {
  return defineCittyPlugin({
    name: 'invocation-guard',
    async setup(context: PluginContext) {
      const subcommands = Object.fromEntries(
        Object.entries(options.subcommands).map(([name, load]) => [
          name,
          async () => toArgsDefinition((await load()).args),
        ])
      );
      const issues = await validateInvocation({
        argsDef: await toArgsDefinition(context.cmd.args),
        commandLabel: options.commandLabel,
        rawArgs: context.rawArgs,
        requireKnownSubcommand: options.requireKnownSubcommand,
        subcommands,
      });
      if (issues.length === 0) {
        return;
      }
      const emitHumanIssues = (): void => {
        for (const line of issues) {
          console.error(line);
        }
      };
      if (options.resolveJsonMode?.(context.rawArgs) === true) {
        emitHumanIssues();
        console.log(
          JSON.stringify({
            error: issues.join('\n'),
            errors: issues,
            ok: false,
          })
        );
      } else {
        emitHumanIssues();
      }
      process.exit(1);
    },
  });
}
