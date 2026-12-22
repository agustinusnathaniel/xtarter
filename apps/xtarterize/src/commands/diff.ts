import { Effect } from 'effect';

import { cliCommand } from '@/commands/command.js';
import { openSession } from '@/session.js';
import { reportArgs } from '@/utils/args.js';
import { isActionableStatus } from '@/utils/display.js';

export const diffCommand = cliCommand({
  args: reportArgs,
  description: 'Show pending changes without applying',
  name: 'diff',
  program: (args) =>
    Effect.gen(function* () {
      const session = yield* openSession(args);
      if (!session) {
        return;
      }
      session.reportOutcome(
        session.dryRun(
          session.tasks.filter((entry) =>
            isActionableStatus(entry.status, true)
          )
        )
      );
    }),
});
