import type { ResolvedTask, TaskStatus } from '@xtarterize/core';
import { Effect } from 'effect';

import type { PromptError } from '@/ui/prompter.js';
import { Prompter } from '@/ui/prompter.js';
import { defaultSelectedIds } from '@/utils/display.js';

const STATUS_HINTS: Record<TaskStatus, string> = {
  conflict: 'conflict',
  new: 'new file',
  patch: 'needs update',
  skip: 'up to date',
};

/** Failed checks stay distinct from real conflicts, which share the status. */
function hintFor(entry: ResolvedTask): string {
  return entry.error === undefined
    ? STATUS_HINTS[entry.status]
    : 'check failed';
}

/** Resolve selected task IDs, or `null` when the user cancels the prompt. */
export function selectTasks(
  tasks: Array<ResolvedTask>
): Effect.Effect<Array<string> | null, PromptError, Prompter> {
  const options = tasks.map((entry) => ({
    hint: hintFor(entry),
    label: `${entry.task.label} (${entry.task.id})`,
    value: entry.task.id,
  }));

  return Effect.flatMap(Prompter, (prompter) =>
    prompter.multiselect<string>({
      initialValues: defaultSelectedIds(tasks),
      message: 'Select tasks to apply:',
      options,
    })
  );
}

export function buildGroupedOptions(
  tasks: Array<ResolvedTask>
): Record<string, Array<{ value: string; label: string }>> {
  const groups: Record<string, Array<{ value: string; label: string }>> = {};
  for (const entry of tasks) {
    const group = entry.task.group;
    if (!groups[group]) {
      groups[group] = [];
    }
    groups[group].push({
      label: `${entry.task.label} (${entry.task.id}) - ${hintFor(entry)}`,
      value: entry.task.id,
    });
  }
  return groups;
}

/** Resolve the selected task IDs, or `null` when the user cancels. */
export function selectTasksGrouped(
  tasks: Array<ResolvedTask>
): Effect.Effect<Array<string> | null, PromptError, Prompter> {
  return Effect.flatMap(Prompter, (prompter) =>
    prompter.groupMultiselect({
      initialValues: defaultSelectedIds(tasks),
      message: 'Select tasks to add:',
      options: buildGroupedOptions(tasks),
      required: true,
    })
  );
}
