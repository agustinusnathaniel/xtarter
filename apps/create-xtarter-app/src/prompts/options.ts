import { confirm } from '@clack/prompts';
import { abortIfCancelled, askOrFail } from '@xtarterize/core/plain';

import { NO_ANSWER_HINT } from '@/constants';

async function confirmPrompt(
  message: string,
  initialValue: boolean
): Promise<boolean> {
  const result = await askOrFail(NO_ANSWER_HINT, (signal) =>
    confirm({ initialValue, message, signal })
  );
  abortIfCancelled(result);
  return result;
}

export async function promptGitInit(): Promise<boolean> {
  return confirmPrompt('Initialize a git repository?', true);
}

export async function promptCleanCI(): Promise<boolean> {
  return confirmPrompt(
    'Remove CI/CD configurations (GitHub Actions, Vercel, etc.)?',
    false
  );
}
