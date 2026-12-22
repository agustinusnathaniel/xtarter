import fs from 'node:fs/promises';
import {
  assertPathWithin,
  createSpinner,
  describeCause,
  listBackups,
  logError,
  logInfo,
  logSuccess,
  readRunManifest,
  restoreBackup,
} from '@xtarterize/core';
import { Effect } from 'effect';

import { cliCommand } from '@/commands/command.js';
import type { CliError, CliServices } from '@/runtime.js';
import { openRuntime } from '@/session.js';
import { undoPayload } from '@/ui/json-payloads.js';
import { reportCancelled, reportFailure, reportResult } from '@/ui/output.js';
import type { PromptError } from '@/ui/prompter.js';
import { Prompter } from '@/ui/prompter.js';
import { reportArgs } from '@/utils/args.js';
import type { RuntimeArgs } from '@/utils/runtime.js';

async function loadManifest(cwd: string, quiet: boolean) {
  const s = createSpinner(quiet);
  s.start('Reading last run manifest...');
  const manifest = await readRunManifest(cwd);
  s.stop('Manifest loaded');
  return manifest;
}

function printManifest(manifest: {
  files: Array<string>;
  timestamp: string;
}): void {
  console.log('');
  console.log(`Last run: ${manifest.timestamp}`);
  console.log(`Files modified: ${manifest.files.length}`);
  console.log('');
  for (const filepath of manifest.files) {
    console.log(`  ${filepath}`);
  }
  console.log('');
}

function promptRestoreConfirm(
  manifest: { files: Array<string> },
  quiet: boolean
): Effect.Effect<boolean | null, PromptError, Prompter> {
  if (quiet) {
    return Effect.succeed(true);
  }
  return Effect.flatMap(Prompter, (prompter) =>
    prompter.confirm({
      message: `Restore ${manifest.files.length} file(s) to their previous state?`,
    })
  );
}

async function restoreManifestFiles(
  cwd: string,
  manifest: { files: Array<string> },
  quiet: boolean
): Promise<{ restored: number; removedCount: number; errors: Array<string> }> {
  const s = createSpinner(quiet);
  s.start('Restoring files...');
  let restored = 0;
  let removedCount = 0;
  const errors: Array<string> = [];
  for (const filepath of manifest.files) {
    try {
      const backups = await listBackups(cwd, filepath);
      if (backups.length === 0) {
        await removeCreatedFile(cwd, filepath);
        restored++;
        removedCount++;
        continue;
      }
      await restoreBackup(cwd, backups[0]);
      restored++;
    } catch (error) {
      errors.push(`${filepath}: ${describeCause(error)}`);
    }
  }
  s.stop('Files restored');
  return { errors, removedCount, restored };
}

function printUndoResult(
  errors: Array<string>,
  restored: number,
  total: number
): void {
  console.log('');
  if (errors.length > 0) {
    logError(`${errors.length} error(s):`);
    for (const error of errors) {
      logError(`  - ${error}`);
    }
  }
  logSuccess(`Restored ${restored}/${total} files`);
}

/**
 * Delete a file that the run created. `assertPathWithin` rejects paths that
 * escape the target directory, mirroring the guard in `restoreBackup`.
 */
async function removeCreatedFile(cwd: string, filepath: string): Promise<void> {
  await fs.rm(assertPathWithin(cwd, filepath), { force: true });
}

/** The `undo` command as one program: open once, preview, confirm, restore. */
export function undoProgram(
  args: RuntimeArgs
): Effect.Effect<void, CliError, CliServices> {
  return Effect.gen(function* () {
    const runtime = yield* openRuntime(args);
    if (!runtime) {
      return;
    }
    const { cwd, format, quiet } = runtime;
    const manifest = yield* Effect.promise(() => loadManifest(cwd, quiet));
    if (!manifest?.files.length) {
      reportFailure(format, { error: 'No previous run found' }, () => {
        logError('No previous run found. Nothing to undo.');
        logInfo('Run `xtarterize init` or `xtarterize add` first.');
      });
      return;
    }
    if (format === 'terminal') {
      printManifest(manifest);
    }
    const proceed = yield* promptRestoreConfirm(manifest, quiet);
    if (!proceed) {
      reportCancelled(format);
      return;
    }
    const result = yield* Effect.promise(() =>
      restoreManifestFiles(cwd, manifest, quiet)
    );
    reportResult(format, undoPayload(manifest, result), () =>
      printUndoResult(result.errors, result.restored, manifest.files.length)
    );
  });
}

export const undoCommand = cliCommand({
  args: reportArgs,
  description: 'Undo the last xtarterize run by restoring backed-up files',
  name: 'undo',
  program: undoProgram,
});
