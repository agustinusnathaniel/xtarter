/**
 * The JSON shape of every command result. `JSON.stringify` drops undefined
 * fields, so optional ones need no guard here.
 */
import type {
  ApplyTiming,
  Backup,
  DiagnosticCheck,
  FileDiff,
  InquiryResult,
  ProjectProfile,
  ResolvedTask,
  ResolveTiming,
  TaskStatus,
} from '@xtarterize/core';
import { resolveFailureMessage } from '@xtarterize/core';

import type { SessionOutcome } from '@/session.js';
import { sumDiffStats } from '@/ui/diff-display.js';
import type { JsonPayload } from '@/ui/output.js';

function formatTaskList(tasks: Array<ResolvedTask>) {
  return tasks.map(({ error, status, task }) => ({
    checkError: error,
    group: task.group,
    id: task.id,
    label: task.label,
    status,
  }));
}

function failedMessages(diagnostics: Array<DiagnosticCheck>): Array<string> {
  return diagnostics
    .filter((diagnostic) => diagnostic.status === 'fail')
    .map((diagnostic) => diagnostic.message);
}

export function checkPayload(options: {
  diagnostics: Array<DiagnosticCheck>;
  tasks: Array<ResolvedTask>;
  timing?: ResolveTiming;
}) {
  const { diagnostics, tasks, timing } = options;
  const failures = failedMessages(diagnostics);
  const summary = {
    conformant: tasks.filter((entry) => entry.status === 'skip').length,
    total: tasks.length,
  };
  return {
    diagnostics,
    errors: [
      ...tasks
        .filter((entry) => entry.error !== undefined)
        .map(resolveFailureMessage),
      ...failures,
    ],
    ok: failures.length === 0 && summary.conformant === summary.total,
    summary,
    tasks: formatTaskList(tasks),
    timing,
  };
}

interface ListResultOptions {
  profile: ProjectProfile;
  tasks: Array<ResolvedTask>;
  timing?: ResolveTiming;
}

export function listPayload(options: ListResultOptions): JsonPayload {
  const { profile, tasks, timing } = options;
  return {
    errors: [],
    ok: true,
    profile: {
      bundler: profile.bundler,
      framework: profile.framework,
      packageManager: profile.packageManager,
      typescript: profile.typescript,
    },
    tasks: formatTaskList(tasks),
    timing,
  };
}

interface QueryResultOptions {
  query: string;
  results: Array<InquiryResult>;
  statuses: Map<string, TaskStatus>;
}

export function queryPayload(options: QueryResultOptions): JsonPayload {
  const { query, results, statuses } = options;
  return {
    count: results.length,
    errors: [],
    ok: true,
    query,
    results: results.map((result) => ({
      group: result.task.group,
      label: result.task.label,
      relevance: result.relevance,
      signals: result.signals,
      status: statuses.get(result.taskId),
      taskId: result.taskId,
    })),
    type: 'query',
  };
}

export function doctorPayload(
  diagnostics: Array<DiagnosticCheck>,
  summary: { pass: number; warn: number; fail: number; total: number }
): JsonPayload {
  return {
    diagnostics,
    errors: failedMessages(diagnostics),
    ok: summary.fail === 0,
    summary,
  };
}

export function runPayload(outcome: SessionOutcome): JsonPayload {
  return {
    applied: outcome.applied,
    errors: outcome.errors,
    ok: outcome.ok,
    skipped: outcome.skipped,
    message: outcome.message,
    hint: outcome.hint,
    taskId: outcome.taskId,
    status: outcome.taskStatus,
    timing: outcome.recordTiming
      ? formatTiming(outcome.timing, outcome.applyTiming)
      : undefined,
  };
}

function formatTiming(resolve: ResolveTiming, apply?: ApplyTiming) {
  return {
    ...resolve,
    applyMs: apply?.applyMs,
    tasks: apply?.tasks.length ? apply.tasks : undefined,
  };
}

export function restorePayload(filepath: string, backup: Backup): JsonPayload {
  return {
    errors: [],
    filepath,
    ok: true,
    restoredFrom: backup.backupPath,
    timestamp: backup.timestamp,
  };
}

export function undoPayload(
  manifest: { files: Array<string>; timestamp: string },
  result: { errors: Array<string>; removedCount: number; restored: number }
): JsonPayload {
  const { errors, removedCount, restored } = result;
  return {
    errors,
    files: manifest.files,
    ok: errors.length === 0,
    restored,
    timestamp: manifest.timestamp,
    total: manifest.files.length,
    removed: removedCount || undefined,
  };
}

/** Pending changes. `ok` means there are none and every task resolved. */
export function diffPayload(
  diffs: Array<FileDiff>,
  errors: Array<string>
): JsonPayload {
  return {
    errors,
    files: diffs.map((diff) => ({
      action: diff.before === null ? 'create' : 'modify',
      after: diff.after,
      before: diff.before ?? undefined,
      filepath: diff.filepath,
      hunks: diff.hunks,
      semantic: diff.semantic,
      stats: diff.stats,
    })),
    ok: diffs.length === 0 && errors.length === 0,
    summary: {
      total: diffs.length,
      failures: errors.length || undefined,
      stats: sumDiffStats(diffs),
    },
  };
}
