import { pc, statusTag } from '@xtarterize/core';

import { cliCommand } from '@/commands/command.js';
import { runCliProgram } from '@/runtime.js';
import { openSession } from '@/session.js';
import { formatListResult } from '@/ui/json-formatter.js';
import { commonArgs, formatArgs } from '@/utils/args.js';
import { taskStatusIcon } from '@/utils/display.js';
import { printTiming } from '@/utils/timing-display.js';

export const listCommand = cliCommand({
  args: { ...commonArgs, ...formatArgs },
  description: 'List all available tasks',
  name: 'list',
  program: async (args) => {
    const session = await runCliProgram(openSession(args), {
      jsonMode: args.json === true || args.format === 'json',
    });
    if (!session) {
      return;
    }
    const { checkErrors, profile, runtime, statuses, tasks, timing } = session;

    if (runtime.format === 'json') {
      console.log(
        formatListResult({ checkErrors, profile, statuses, tasks, timing })
      );
      return;
    }

    let currentGroup = '';

    for (const task of tasks) {
      if (task.group !== currentGroup) {
        currentGroup = task.group;
        console.log('');
        console.log(pc.bold(currentGroup));
      }

      const status = statuses.get(task.id) ?? 'new';
      const icon = taskStatusIcon(status);
      const checkError = checkErrors.get(task.id);

      console.log(
        `  ${icon} ${task.label.padEnd(40)} ${pc.dim(task.id)} ${statusTag(status)}${checkError === undefined ? '' : ` ${pc.red('check failed')}`}`
      );
    }

    if (!runtime.quiet) {
      console.log('');
      printTiming(timing);
    }
  },
});
