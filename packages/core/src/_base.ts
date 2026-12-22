import type { Effect } from 'effect';

import type { ProjectProfile } from '@/detect.js';
import type { TaskError } from '@/errors.js';
import type { ProcessRunner } from '@/services/process-runner.js';

export type TaskStatus = 'new' | 'patch' | 'skip' | 'conflict';

export type TaskScope = 'root' | 'package' | 'both';

export interface DiffHunk {
  added: number;
  header: string;
  lines: Array<string>;
  removed: number;
}

export interface ChangeStats {
  added: number;
  removed: number;
}

export interface SemanticEntry {
  added?: Record<string, string>;
  modified?: Record<string, { before: string; after: string }>;
  removed?: Record<string, string>;
}

export interface FileDiff {
  after: string;
  before: string | null;
  filepath: string;
  hunks?: Array<DiffHunk>;
  semantic?: SemanticEntry;
  stats?: ChangeStats;
}

export interface TaskSearchMeta {
  /** Config files this task modifies, e.g. ["tsconfig.json", "biome.json"] */
  configTargets: Array<string>;
  /** Extra keywords for search not obvious from label/id, e.g. ["types", "type-safe", "strict"] */
  keywords: Array<string>;
}

/** A dependency the apply plan installs before tasks run. */
export interface TaskDep {
  depName: string;
  dev: boolean;
  /**
   * A package that needs a recent version of this one. Adding it also brings an
   * older copy of this dependency up to date.
   */
  peerOf?: string;
}

/** What a task would do to the project as it is on disk now. */
export interface TaskResolution {
  /** Installed in one batch, across all planned tasks, before any `apply`. */
  deps: Array<TaskDep>;
  diffs: Array<FileDiff>;
  status: TaskStatus;
}

/** Services a task may require while running. */
export type TaskServices = ProcessRunner;

/** A choice the user can narrow before an interactive apply. */
export interface TaskChoiceOption {
  label: string;
  value: string;
}

export interface TaskChoices {
  message: string;
  /** Choices grouped by heading, in display order; every option starts selected. */
  options: (
    cwd: string,
    profile: ProjectProfile
  ) => Effect.Effect<
    Record<string, Array<TaskChoiceOption>>,
    TaskError,
    TaskServices
  >;
  /** The same task restricted to the chosen values. */
  restrict: (values: Array<string>) => Task;
}

/**
 * One conformance task. `resolve` is the only question the pipeline asks, so
 * the status, the preview, and the dependencies always describe the same read.
 */
export interface Task {
  applicable: (profile: ProjectProfile) => boolean;
  /**
   * Write the change. Reads the project again instead of taking a resolution,
   * because the dependency install edits package.json in between.
   */
  apply: (
    cwd: string,
    profile: ProjectProfile
  ) => Effect.Effect<void, TaskError, TaskServices>;
  /** Optional: let interactive runs narrow what `apply` does. */
  choices?: TaskChoices;
  group: string;
  id: string;
  label: string;
  resolve: (
    cwd: string,
    profile: ProjectProfile
  ) => Effect.Effect<TaskResolution, TaskError, TaskServices>;
  scope: TaskScope;
  searchMeta?: TaskSearchMeta;
}
