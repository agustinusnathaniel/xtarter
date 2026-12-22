import { cancel, isCancel, spinner } from '@clack/prompts';

export function abortIfCancelled<T>(
  result: T,
  message = 'Operation cancelled'
): asserts result is Exclude<T, symbol> {
  if (isCancel(result)) {
    cancel(message);
    process.exit(0);
  }
}

/**
 * Ask a question, and fail if input ends before it is answered. Clack never
 * notices that, so Node would run out of work and exit 0 as if the command had
 * succeeded. Piped answers still count. `hint` says how to avoid the question.
 */
export async function askOrFail<T>(
  hint: string,
  ask: (signal: AbortSignal) => Promise<T>
): Promise<T> {
  const controller = new AbortController();
  const giveUp = () => controller.abort();
  process.once('beforeExit', giveUp);
  try {
    const answer = await ask(controller.signal);
    if (controller.signal.aborted) {
      throw new Error(`No answer was given, so nothing was done. ${hint}`);
    }
    return answer;
  } finally {
    process.off('beforeExit', giveUp);
  }
}

interface SpinnerHandle {
  start: (message: string) => void;
  stop: (message?: string) => void;
}

export function createSpinner(quiet: boolean): SpinnerHandle {
  const s = spinner();
  return {
    start(message: string) {
      if (!quiet) {
        s.start(message);
      }
    },
    stop(message?: string) {
      if (!quiet) {
        s.stop(message || '');
      }
    },
  };
}
