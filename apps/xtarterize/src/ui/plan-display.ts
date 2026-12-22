import type { ResolvedTask } from '@xtarterize/core';
import { pc, statusTag } from '@xtarterize/core';

import { createCliTable } from '@/ui/table-chars.js';

export function displayPlan(
  tasks: Array<ResolvedTask>,
  title = 'Conformance plan'
): void {
  console.log('');
  console.log(pc.bold(title));
  console.log('');

  const table = createCliTable('Status', 'Task', 'ID', 'Group');

  for (const { status, task } of tasks) {
    table.push([
      statusTag(status),
      task.label,
      pc.dim(task.id),
      pc.dim(task.group),
    ]);
  }

  console.log(table.toString());
  console.log('');
}
