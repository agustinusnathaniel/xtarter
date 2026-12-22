import { pc } from '@xtarterize/core';
import { Effect } from 'effect';

import { cliCommand } from '@/commands/command.js';
import { openSession } from '@/session.js';
import { listPayload } from '@/ui/json-payloads.js';
import { reportResult } from '@/ui/output.js';
import { reportArgs } from '@/utils/args.js';
import { formatTaskRow } from '@/utils/display.js';
import { printTiming } from '@/utils/timing-display.js';

export const listCommand = cliCommand({
  args: reportArgs,
  description: 'List all available tasks',
  name: 'list',
  program: (args) =>
    Effect.gen(function* () {
      const session = yield* openSession(args);
      if (!session) {
        return;
      }
      const { profile, runtime, tasks, timing } = session;

      reportResult(
        runtime.format,
        listPayload({ profile, tasks, timing }),
        () => {
          let currentGroup = '';
          for (const entry of tasks) {
            if (entry.task.group !== currentGroup) {
              currentGroup = entry.task.group;
              console.log('');
              console.log(pc.bold(currentGroup));
            }
            console.log(formatTaskRow(entry));
          }
          if (!runtime.quiet) {
            console.log('');
            printTiming(timing);
          }
        }
      );
    }),
});
