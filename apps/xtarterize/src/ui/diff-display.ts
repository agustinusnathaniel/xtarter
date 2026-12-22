import type { DiffHunk, FileDiff } from '@xtarterize/core';
import { actionTag, formatDiffHeader, pc } from '@xtarterize/core';

import { createCliTable } from '@/ui/table-chars.js';

export function displayDiffs(diffs: Array<FileDiff>): void {
  if (diffs.length === 0) {
    return;
  }
  const totalStats = sumDiffStats(diffs);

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

export function sumDiffStats(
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
