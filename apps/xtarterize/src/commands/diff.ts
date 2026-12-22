import { cliCommand } from '@/commands/command.js';
import { runCliProgram } from '@/runtime.js';
import { openSession } from '@/session.js';
import { reportArgs } from '@/utils/args.js';
import { isActionableStatus } from '@/utils/display.js';

export const diffCommand = cliCommand({
  args: reportArgs,
  description: 'Show pending changes without applying',
  name: 'diff',
  program: async (args) => {
    const session = await runCliProgram(openSession(args), {
      jsonMode: args.json === true || args.format === 'json',
    });
    if (!session) {
      return;
    }

    session.reportOutcome(
      session.dryRun(
        session.tasks.filter((entry) => isActionableStatus(entry.status, true))
      )
    );
  },
});
