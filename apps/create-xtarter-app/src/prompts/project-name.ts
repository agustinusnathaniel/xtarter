import { text } from '@clack/prompts';
import { abortIfCancelled, askOrFail } from '@xtarterize/core/plain';

import { NO_ANSWER_HINT } from '@/constants';

const PROJECT_NAME_REGEX = /^[a-zA-Z0-9-_]+$/u;

export async function promptProjectName(): Promise<string> {
  const result = await askOrFail(NO_ANSWER_HINT, (signal) =>
    text({
      signal,
      message: 'What is your project named?',
      placeholder: 'my-app',
      validate: (value) => {
        if (!value || value.trim().length === 0) {
          return 'Project name is required';
        }
        if (!PROJECT_NAME_REGEX.test(value)) {
          return 'Name can only contain letters, numbers, hyphens, and underscores';
        }
        if (value.length > 214) {
          return 'Name must be less than 214 characters';
        }
      },
    })
  );

  abortIfCancelled(result);

  return result.trim();
}
