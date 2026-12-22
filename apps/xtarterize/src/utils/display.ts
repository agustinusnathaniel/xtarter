import type {
  DiagnosticCheck,
  ResolvedTask,
  TaskStatus,
} from '@xtarterize/core';
import { pc, statusTag } from '@xtarterize/core';

export function diagnosticIcon(status: DiagnosticCheck['status']): string {
  switch (status) {
    case 'pass':
      return pc.green('✔');
    case 'warn':
      return pc.yellow('~');
    case 'fail':
      return pc.red('✗');
  }
}

const STATUS_ICONS: Record<
  TaskStatus,
  { color: (text: string) => string; icon: string }
> = {
  conflict: { color: pc.red, icon: '⚠' },
  new: { color: pc.red, icon: '✗' },
  patch: { color: pc.yellow, icon: '~' },
  skip: { color: pc.green, icon: '✔' },
};

/** One task line, as `list` and `check` print it. */
export function formatTaskRow(entry: ResolvedTask, colored = false): string {
  const { error, status, task } = entry;
  const { color, icon } = STATUS_ICONS[status];
  const failed = error === undefined ? '' : ` ${pc.red('check failed')}`;
  return `  ${colored ? color(icon) : icon} ${task.label.padEnd(40)} ${pc.dim(task.id)} ${statusTag(status)}${failed}`;
}

/** Task IDs selected by default: new files and files that need an update. */
export function defaultSelectedIds(
  entries: Array<ResolvedTask>
): Array<string> {
  return entries
    .filter((entry) => isActionableStatus(entry.status, false))
    .map((entry) => entry.task.id);
}

/**
 * Whether a task status selects the task for an apply run: new files and
 * updates always apply, conflicts apply only when opted in.
 */
export function isActionableStatus(
  status: TaskStatus,
  includeConflicts: boolean
): boolean {
  return status === 'conflict' ? includeConflicts : status !== 'skip';
}
