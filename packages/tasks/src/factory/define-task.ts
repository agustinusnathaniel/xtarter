import type {
  FileDiff,
  ProjectProfile,
  Task,
  TaskDep,
  TaskResolution,
  TaskScope,
  TaskSearchMeta,
  TaskServices,
  TaskStatus,
} from '@xtarterize/core';
import { TaskError, toTaskEffect } from '@xtarterize/core';
import { Effect } from 'effect';

import { hasMissingDeps, writeTaskDiffs } from '@/factory/ops.js';
import type {
  ResolveContext,
  ResolvedTarget,
  TaskTarget,
} from '@/factory/targets.js';
import { deriveConfigTargets, resolveTarget } from '@/factory/targets.js';

export type {
  TargetPolicy,
  TargetPolicyInput,
  TaskTarget,
  TextTarget,
  TransformTarget,
} from '@/factory/targets.js';

/**
 * A spec surface may stay synchronous, return a Promise, or return an Effect
 * that requires the task services. The factory lifts all three shapes into one
 * Effect so callers see a single contract.
 */
export type SpecResult<A> =
  A | Promise<A> | Effect.Effect<A, TaskError, TaskServices>;

export interface TaskAction {
  check: (cwd: string, profile: ProjectProfile) => SpecResult<TaskStatus>;
  run: (cwd: string, profile: ProjectProfile) => SpecResult<void>;
}

/** Declares dependencies from the task's pending diffs and the project. */
export type DepResolver = (
  diffs: Array<FileDiff>,
  context: ResolveContext
) => SpecResult<Array<TaskDep>>;

/** Targets may depend on project state and profile, so they resolve lazily. */
export type SpecTargetResolver = (
  cwd: string,
  profile: ProjectProfile
) => SpecResult<Array<TaskTarget>>;

export interface TaskSpec {
  actions?: Array<TaskAction>;
  applicable: (profile: ProjectProfile) => boolean;
  /** Search config files; derived from `targets` when omitted. */
  configTargets?: Array<string>;
  deps?: Array<TaskDep> | DepResolver;
  group: string;
  id: string;
  /** Extra search keywords, assembled into `searchMeta`. */
  keywords?: Array<string>;
  label: string;
  scope: TaskScope;
  targets?: Array<TaskTarget> | SpecTargetResolver;
}

/** conflict wins over patch, then new, then skip. */
function combineStatuses(statuses: Array<TaskStatus>): TaskStatus {
  if (statuses.includes('conflict')) {
    return 'conflict';
  }
  if (statuses.includes('patch')) {
    return 'patch';
  }
  if (statuses.includes('new')) {
    return 'new';
  }
  return 'skip';
}

function resolveSpec(
  spec: TaskSpec,
  context: ResolveContext
): Effect.Effect<TaskResolution, TaskError, TaskServices> {
  return Effect.gen(function* () {
    const declared = spec.targets;
    const declaredTargets =
      typeof declared === 'function'
        ? yield* toTaskEffect(spec.id, () =>
            declared(context.cwd, context.profile)
          )
        : (declared ?? []);
    const targets: Array<ResolvedTarget> = [];
    for (const target of declaredTargets) {
      targets.push(
        yield* toTaskEffect(spec.id, () => resolveTarget(target, context))
      );
    }
    const statuses: Array<TaskStatus> = [];
    for (const action of spec.actions ?? []) {
      statuses.push(
        yield* toTaskEffect(spec.id, () =>
          action.check(context.cwd, context.profile)
        )
      );
    }
    const diffs = targets.flatMap(({ diff }) => diff ?? []);
    const { deps: declaredDeps = [] } = spec;
    const deps =
      typeof declaredDeps === 'function'
        ? yield* toTaskEffect(spec.id, () => declaredDeps(diffs, context))
        : declaredDeps;
    const needsInstall = yield* toTaskEffect(spec.id, () =>
      hasMissingDeps(context.cwd, deps)
    );
    for (const { exists, status } of targets) {
      // A file that already matches still needs the plan to install its
      // dependencies, so it is not a skip until they are present.
      statuses.push(
        needsInstall && exists && status === 'skip' ? 'patch' : status
      );
    }
    return { deps, diffs, status: combineStatuses(statuses) };
  });
}

function applySpec(
  spec: TaskSpec,
  context: ResolveContext
): Effect.Effect<void, TaskError, TaskServices> {
  return Effect.gen(function* () {
    const { cwd, profile } = context;
    // Resolving again at apply time reads files fresh, so writes since the
    // plan (such as the dependency install touching package.json) survive.
    const { diffs } = yield* resolveSpec(spec, context);
    yield* toTaskEffect(spec.id, () => writeTaskDiffs(cwd, diffs));
    for (const action of spec.actions ?? []) {
      yield* toTaskEffect(spec.id, () => action.run(cwd, profile));
    }
  });
}

/**
 * Label a method failure `<method> failed: <String(cause)>`, keeping the raw
 * cause. Internal lifts carry their raw cause (even `undefined`) as an own
 * `cause` property; a failure the spec authored passes its own value through.
 */
function labelFailure<A>(
  specId: string,
  method: string,
  effect: Effect.Effect<A, TaskError, TaskServices>
): Effect.Effect<A, TaskError, TaskServices> {
  return Effect.mapError(effect, (failure) => {
    const cause = Object.hasOwn(failure, 'cause') ? failure.cause : failure;
    return new TaskError({
      cause,
      message: `${method} failed: ${String(cause)}`,
      taskId: specId,
    });
  });
}

/** Search metadata; `configTargets` is derived from static targets unless authored. */
function resolveSearchMeta(spec: TaskSpec): TaskSearchMeta | undefined {
  const { configTargets, keywords } = spec;
  if (configTargets === undefined && keywords === undefined) {
    return undefined;
  }
  return {
    configTargets:
      configTargets ??
      (Array.isArray(spec.targets) ? deriveConfigTargets(spec.targets) : []),
    keywords: keywords ?? [],
  };
}

/**
 * Build a Task from a declarative spec. The spec resolves on every call, so
 * `apply` sees writes made since the plan, and spec functions may be
 * synchronous, async, or Effect-based.
 */
export function defineTask(spec: TaskSpec): Task {
  return {
    applicable: spec.applicable,
    apply: (cwd, profile) =>
      labelFailure(
        spec.id,
        'defineTask.apply',
        applySpec(spec, { cwd, profile })
      ),
    group: spec.group,
    id: spec.id,
    label: spec.label,
    resolve: (cwd, profile) =>
      labelFailure(
        spec.id,
        'defineTask.resolve',
        resolveSpec(spec, { cwd, profile })
      ),
    scope: spec.scope,
    searchMeta: resolveSearchMeta(spec),
  };
}

/** defineTask sugar for the common case of exactly one static target. */
export function defineSingleTargetTask(
  spec: Omit<TaskSpec, 'targets'> & { target: TaskTarget }
): Task {
  return defineTask({ ...spec, targets: [spec.target] });
}
