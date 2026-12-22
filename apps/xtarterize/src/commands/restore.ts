import type { Backup } from '@xtarterize/core';
import {
  createSpinner,
  describeCause,
  listBackups,
  logError,
  logSuccess,
  restoreBackup,
  toBackupError,
} from '@xtarterize/core';
import { Effect } from 'effect';

import { cliCommand } from '@/commands/command.js';
import type { CliError, CliServices } from '@/runtime.js';
import { openRuntime } from '@/session.js';
import { restorePayload } from '@/ui/json-payloads.js';
import { reportCancelled, reportFailure, reportResult } from '@/ui/output.js';
import type { PromptError } from '@/ui/prompter.js';
import { Prompter } from '@/ui/prompter.js';
import { reportArgs, yesArg } from '@/utils/args.js';
import type { RuntimeArgs } from '@/utils/runtime.js';

export interface RestoreCommandArgs extends RuntimeArgs {
  filepath?: string;
  yes?: boolean;
}

function loadBackups(
  cwd: string,
  filepath: string,
  quiet: boolean
): Promise<Array<Backup>> {
  const s = createSpinner(quiet);
  s.start('Loading backups...');
  return listBackups(cwd, filepath).finally(() => s.stop());
}

function promptRestoreConfirm(
  backups: Array<Backup>,
  yes: boolean
): Effect.Effect<Backup | null, PromptError, Prompter> {
  if (backups.length === 1 || yes) {
    return Effect.succeed(backups[0]);
  }
  return Effect.flatMap(Prompter, (prompter) =>
    prompter.select<Backup>({
      message: 'Select backup to restore:',
      options: backups.map((b) => ({
        label: `${b.timestamp} - ${b.backupPath}`,
        value: b,
      })),
    })
  );
}

/** The `restore` command as one program: open once, prompt, restore. */
export function restoreProgram(
  args: RestoreCommandArgs
): Effect.Effect<void, CliError, CliServices> {
  return Effect.gen(function* () {
    const runtime = yield* openRuntime(args);
    if (!runtime) {
      return;
    }
    const { cwd, format, quiet } = runtime;
    const { filepath } = args;
    if (!filepath) {
      reportFailure(format, { error: 'File path required' }, () =>
        logError('File path required. Usage: xtarterize restore <filepath>')
      );
      return;
    }
    const backups = yield* Effect.tryPromise({
      catch: (cause) => toBackupError(cause, filepath),
      try: () => loadBackups(cwd, filepath, quiet),
    });
    if (backups.length === 0) {
      reportFailure(format, { error: 'No backups found', filepath }, () =>
        logError(`No backups found for ${filepath}`)
      );
      return;
    }
    const selected = yield* promptRestoreConfirm(
      backups,
      args.yes === true || format === 'json'
    );
    if (selected === null) {
      reportCancelled(format);
      return;
    }
    const error = yield* Effect.promise(() =>
      restoreBackup(cwd, selected).then(() => null, describeCause)
    );
    if (error !== null) {
      reportFailure(format, { error, filepath }, () =>
        logError(`Failed to restore: ${error}`)
      );
      return;
    }
    reportResult(format, restorePayload(filepath, selected), () =>
      logSuccess(`Restored ${filepath} from backup`)
    );
  });
}

export const restoreCommand = cliCommand({
  args: {
    ...reportArgs,
    filepath: {
      description: 'File to restore (e.g., tsconfig.json)',
      required: false,
      type: 'positional',
    },
    yes: yesArg,
  },
  description: 'Restore a file from backup',
  name: 'restore',
  program: restoreProgram,
});
