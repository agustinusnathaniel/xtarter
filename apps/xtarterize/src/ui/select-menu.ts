import type { Task, TaskStatus } from '@xtarterize/core';
import { Effect } from 'effect';

import type { TaskWithStatus } from '@/commands/add/types.js';
import type { PromptError } from '@/ui/prompter.js';
import { Prompter } from '@/ui/prompter.js';
import { defaultSelectedIds, statusHint } from '@/utils/display.js';

/** Hint for a picker entry: check failures stay distinct from real conflicts. */
function hintForEntry(
  entry: TaskWithStatus | { status?: TaskStatus; task: { id: string } },
  checkErrors?: ReadonlyMap<string, string>
): string {
  if (checkErrors?.has(entry.task.id)) {
    return 'check failed';
  }
  return statusHint(entry.status);
}

/** Resolve selected task IDs, or `null` when the user cancels the prompt. */
export function selectTasks(
  tasks: Array<Task>,
  statuses: Map<string, TaskStatus>,
  checkErrors?: ReadonlyMap<string, string>
): Effect.Effect<Array<string> | null, PromptError, Prompter> {
  const options = tasks.map((task) => ({
    hint: checkErrors?.has(task.id)
      ? 'check failed'
      : statusHint(statuses.get(task.id)),
    label: `${task.label} (${task.id})`,
    value: task.id,
  }));

  const defaultSelected = defaultSelectedIds(
    tasks.map((task) => ({ status: statuses.get(task.id), task }))
  );

  return Effect.flatMap(Prompter, (prompter) =>
    prompter.multiselect<string>({
      initialValues: defaultSelected,
      message: 'Select tasks to apply:',
      options,
    })
  );
}

export function buildGroupedOptions(
  tasksWithStatus: Array<TaskWithStatus>,
  checkErrors?: ReadonlyMap<string, string>
): Record<string, Array<{ value: string; label: string }>> {
  const groups: Record<string, Array<{ value: string; label: string }>> = {};
  for (const entry of tasksWithStatus) {
    const group = entry.task.group;
    if (!groups[group]) {
      groups[group] = [];
    }
    const hint = hintForEntry(entry, checkErrors);
    groups[group].push({
      label: `${entry.task.label} (${entry.task.id})${hint ? ` - ${hint}` : ''}`,
      value: entry.task.id,
    });
  }
  return groups;
}

/** Resolve the selected task IDs, or `null` when the user cancels. */
export function selectTasksGrouped(
  tasksWithStatus: Array<TaskWithStatus>,
  checkErrors?: ReadonlyMap<string, string>
): Effect.Effect<Array<string> | null, PromptError, Prompter> {
  return Effect.flatMap(Prompter, (prompter) =>
    prompter.groupMultiselect({
      initialValues: defaultSelectedIds(tasksWithStatus),
      message: 'Select tasks to add:',
      options: buildGroupedOptions(tasksWithStatus, checkErrors),
      required: true,
    })
  );
}
