import type { DiffHunk, FileDiff } from '@xtarterize/core';
import { actionTag, formatDiffHeader, pc } from '@xtarterize/core';

import { createCliTable } from '@/ui/table-chars.js';

export type DisplayFormat = 'terminal' | 'json';

// biome-ignore lint/complexity/useMaxParams: dry-run errors ride the existing positional display signature so terminal call sites stay untouched
export function displayDiffs(
  diffs: Array<FileDiff>,
  format: DisplayFormat = 'terminal',
  failures = 0,
  errors: Array<string> = []
): void {
  // JSON mode always emits a machine-readable payload - including the
  // empty-diffs case - so consumers can always parse stdout. Terminal
  // mode has nothing to render when diffs are empty.
  if (format === 'json') {
    console.log(JSON.stringify(buildJsonOutput(diffs, failures, errors)));
    return;
  }

  if (diffs.length === 0) {
    return;
  }

  displayTerminalDiffs(diffs);
}

function displayTerminalDiffs(diffs: Array<FileDiff>): void {
  const totalStats = computeTotalStats(diffs);

  const table = createCliTable('Action', 'File', 'Changes');

  for (const diff of diffs) {
    const isNew = diff.before === null;
    const action = actionTag(isNew ? 'create' : 'modify');
    const stats = diff.stats
      ? `${pc.green(`+${diff.stats.added}`)} ${pc.red(`-${diff.stats.removed}`)}`
      : '';
    table.push([action, diff.filepath, stats]);
  }

  console.log('');
  console.log(pc.bold('Files to change'));
  console.log('');
  console.log(table.toString());

  if (totalStats) {
    console.log(
      `  ${pc.dim('Total:')} ${pc.green(`+${totalStats.added}`)} ${pc.red(`-${totalStats.removed}`)} ${pc.dim('across')} ${pc.bold(String(diffs.length))} ${pc.dim('files')}`
    );
  }

  console.log('');

  for (const diff of diffs) {
    renderFileDiff(diff);
  }
}

function renderFileDiff(diff: FileDiff): void {
  const isNew = diff.before === null;
  const stats = diff.stats
    ? `  ${pc.green(`+${diff.stats.added}`)} ${pc.red(`-${diff.stats.removed}`)}`
    : '';

  console.log(pc.bold(formatDiffHeader(diff.filepath, isNew)) + stats);
  console.log('');

  if (diff.hunks) {
    renderHunkDiff(diff.hunks);
  }

  console.log('');
}

function renderHunkDiff(hunks: Array<DiffHunk>): void {
  for (const hunk of hunks) {
    console.log(pc.cyan(hunk.header));
    for (const line of hunk.lines) {
      if (line.startsWith('+ ')) {
        console.log(pc.green(line));
      } else if (line.startsWith('- ')) {
        console.log(pc.red(line));
      } else {
        console.log(line);
      }
    }
  }
}

function buildJsonOutput(
  diffs: Array<FileDiff>,
  failures = 0,
  errors: Array<string> = []
): JsonOutput {
  const totalStats = computeTotalStats(diffs);

  return {
    errors: [...errors],
    files: diffs.map((diff) => ({
      action: diff.before === null ? 'create' : 'modify',
      after: diff.after,
      before: diff.before ?? undefined,
      filepath: diff.filepath,
      hunks: diff.hunks,
      semantic: diff.semantic,
      stats: diff.stats,
    })),
    ok: diffs.length === 0 && failures === 0 && errors.length === 0,
    summary: {
      total: diffs.length,
      ...(failures > 0 ? { failures } : {}),
      stats: totalStats ?? undefined,
    },
  };
}

interface JsonOutput {
  errors: Array<string>;
  files: Array<
    Omit<FileDiff, 'before'> & { action: 'create' | 'modify'; before?: string }
  >;
  ok: boolean;
  summary: {
    total: number;
    failures?: number;
    stats?: FileDiff['stats'];
  };
}

function computeTotalStats(
  diffs: Array<FileDiff>
): { added: number; removed: number } | undefined {
  let totalAdded = 0;
  let totalRemoved = 0;
  let hasStats = false;
  for (const diff of diffs) {
    if (diff.stats) {
      totalAdded += diff.stats.added;
      totalRemoved += diff.stats.removed;
      hasStats = true;
    }
  }
  return hasStats ? { added: totalAdded, removed: totalRemoved } : undefined;
}
