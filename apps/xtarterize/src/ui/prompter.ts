import type { Option } from '@clack/prompts';
import {
  confirm,
  groupMultiselect,
  isCancel,
  multiselect,
  select,
} from '@clack/prompts';
import { askOrFail } from '@xtarterize/core';
import { Context, Data, Effect, Layer } from 'effect';

export interface ConfirmPromptOptions {
  message: string;
}

export interface SelectPromptOptions<Value> {
  message: string;
  options: Array<Option<Value>>;
}

export interface MultiSelectPromptOptions<Value> {
  initialValues?: Array<Value>;
  message: string;
  options: Array<Option<Value>>;
  required?: boolean;
}

export interface TaskGroupSelectionOptions {
  initialValues: Array<string>;
  message: string;
  options: Record<string, Array<{ label: string; value: string }>>;
  required: boolean;
}

/** Raised when a prompt fails or gets no answer. Cancelling gives `null`. */
export class PromptError extends Data.TaggedError('PromptError')<{
  readonly cause: unknown;
  readonly message: string;
}> {}

/**
 * Interactive prompt seam. Production provides the clack adapter; tests
 * provide a scripted adapter. `null` means the user cancelled the prompt.
 */
export interface PrompterShape {
  confirm: (
    options: ConfirmPromptOptions
  ) => Effect.Effect<boolean | null, PromptError>;
  groupMultiselect: (
    options: TaskGroupSelectionOptions
  ) => Effect.Effect<Array<string> | null, PromptError>;
  multiselect: <Value>(
    options: MultiSelectPromptOptions<Value>
  ) => Effect.Effect<Array<Value> | null, PromptError>;
  select: <Value>(
    options: SelectPromptOptions<Value>
  ) => Effect.Effect<Value | null, PromptError>;
}

function asPromptError(cause: unknown): PromptError {
  return new PromptError({
    cause,
    message: cause instanceof Error ? cause.message : String(cause),
  });
}

const NO_ANSWER_HINT =
  'To run without questions, pass --yes to init, sync, or restore, --quiet to undo or add <task-id>, or --all to add.';

function toEffect<T>(
  prompt: (signal: AbortSignal) => Promise<T>
): Effect.Effect<Exclude<T, symbol> | null, PromptError> {
  return Effect.tryPromise({
    catch: asPromptError,
    try: async () => {
      const result = await askOrFail(NO_ANSWER_HINT, prompt);
      return isCancel(result) ? null : (result as Exclude<T, symbol>);
    },
  });
}

function clackPrompter(): PrompterShape {
  return {
    confirm: ({ message }) =>
      toEffect((signal) => confirm({ message, signal })),
    groupMultiselect: (options) =>
      toEffect((signal) => groupMultiselect({ ...options, signal })),
    multiselect: <Value>(options: MultiSelectPromptOptions<Value>) =>
      toEffect((signal) => multiselect<Value>({ ...options, signal })),
    select: <Value>(options: SelectPromptOptions<Value>) =>
      toEffect((signal) => select<Value>({ ...options, signal })),
  };
}

/** The interactive prompt service, provided by `Prompter.layer` or a stub. */
export class Prompter extends Context.Service<Prompter, PrompterShape>()(
  'xtarterize/Prompter'
) {
  static readonly layer: Layer.Layer<Prompter> = Layer.succeed(
    Prompter,
    clackPrompter()
  );
}
