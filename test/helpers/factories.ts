import type {
  ProjectProfile,
  ResolvedTask,
  Task,
  TaskResolution,
  TaskScope,
  TaskSearchMeta,
} from '@xtarterize/core';
import { Effect } from 'effect';

/** Identity, resolution, and metadata overrides accepted by `makeTask`. */
export interface MakeTaskOptions extends Partial<TaskResolution> {
  applicable?: Task['applicable'];
  apply?: Task['apply'];
  /** Shorthand for a bare `searchMeta` built from config targets. */
  configTargets?: Array<string>;
  group?: string;
  id?: string;
  label?: string;
  /** Replaces the fixed `status`, `diffs`, and `deps`, e.g. to fail. */
  resolve?: Task['resolve'];
  scope?: TaskScope;
  searchMeta?: TaskSearchMeta;
}

/** Build a `Task` that resolves to `new` with no changes unless told otherwise. */
export function makeTask(options: MakeTaskOptions = {}): Task {
  const { deps = [], diffs = [], status = 'new' } = options;
  return {
    applicable: options.applicable ?? (() => true),
    apply: options.apply ?? (() => Effect.void),
    group: options.group ?? 'Test',
    id: options.id ?? 'mock/task',
    label: options.label ?? 'Mock Task',
    resolve: options.resolve ?? (() => Effect.succeed({ deps, diffs, status })),
    scope: options.scope ?? 'both',
    searchMeta:
      options.searchMeta ??
      (options.configTargets
        ? { configTargets: options.configTargets, keywords: [] }
        : undefined),
  };
}

/** A task with the resolution a session holds; `error` makes it a failed one. */
export function makeResolved(
  options: Omit<MakeTaskOptions, 'resolve'> & { error?: string } = {}
): ResolvedTask {
  const { deps = [], diffs = [], error } = options;
  const status = options.status ?? (error === undefined ? 'new' : 'conflict');
  return {
    deps,
    diffs,
    error,
    resolveMs: 1,
    status,
    task: makeTask({ ...options, status }),
  };
}

const baseProfile: ProjectProfile = {
  bundler: null,
  existing: {
    agentsMd: false,
    biome: false,
    changeset: false,
    eslint: false,
    githubWorkflows: [],
    oxfmt: false,
    oxlint: false,
    prettier: false,
    tsconfig: false,
    turbo: false,
  },
  framework: 'node',
  hasGit: false,
  hasGitHub: false,
  monorepo: false,
  monorepoTool: null,
  nodeVersion: '20',
  packageManager: 'pnpm',
  router: null,
  runtime: 'node',
  styling: ['vanilla'],
  typescript: false,
  vitePlus: false,
  workspaceRoot: false,
};

/** Default profile; override any field for the case under test. */
export function makeProfile(
  overrides: Partial<ProjectProfile> = {}
): ProjectProfile {
  return { ...baseProfile, ...overrides };
}
