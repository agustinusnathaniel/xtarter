import type {
  DiagnosticCheck,
  InquiryResult,
  ProjectProfile,
  ResolvedTask,
  ResolveTiming,
  TaskStatus,
} from '@xtarterize/core';
import { resolveFailureMessage } from '@xtarterize/core';

import type { SessionOutcome } from '@/session.js';
import { formatTimingJson } from '@/utils/timing-display.js';

function formatTaskList(tasks: Array<ResolvedTask>) {
  return tasks.map(({ error, status, task }) => ({
    checkError: error,
    group: task.group,
    id: task.id,
    label: task.label,
    status,
  }));
}

interface CheckResultOptions {
  diagnostics: Array<DiagnosticCheck>;
  tasks: Array<ResolvedTask>;
  timing?: ResolveTiming;
}

export function countCheckSummary(tasks: Array<ResolvedTask>): {
  conformant: number;
  total: number;
} {
  return {
    conformant: tasks.filter((entry) => entry.status === 'skip').length,
    total: tasks.length,
  };
}

export function computeCheckOk(
  summary: { conformant: number; total: number },
  diagnostics: Array<DiagnosticCheck>
): boolean {
  const hasFailures = diagnostics.some((d) => d.status === 'fail');
  return !hasFailures && summary.conformant === summary.total;
}

export function formatCheckResult(options: CheckResultOptions): string {
  const { tasks, diagnostics, timing } = options;
  const summary = countCheckSummary(tasks);
  const errors = [
    ...tasks
      .filter((entry) => entry.error !== undefined)
      .map(resolveFailureMessage),
    ...diagnostics
      .filter((diagnostic) => diagnostic.status === 'fail')
      .map((diagnostic) => diagnostic.message),
  ];
  return JSON.stringify({
    diagnostics,
    errors,
    ok: computeCheckOk(summary, diagnostics),
    summary,
    tasks: formatTaskList(tasks),
    timing,
  });
}

interface ListResultOptions {
  profile: ProjectProfile;
  tasks: Array<ResolvedTask>;
  timing?: ResolveTiming;
}

export function formatListResult(options: ListResultOptions): string {
  const { profile, tasks, timing } = options;
  return JSON.stringify({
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
  });
}

interface QueryResultOptions {
  query: string;
  results: Array<InquiryResult>;
  statuses: Map<string, TaskStatus>;
}

export function formatQueryResult(options: QueryResultOptions): string {
  const { query, results, statuses } = options;
  return JSON.stringify({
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
  });
}

export function formatDoctorResult(
  diagnostics: Array<DiagnosticCheck>,
  summary: { pass: number; warn: number; fail: number; total: number }
): string {
  return JSON.stringify({
    diagnostics,
    errors: diagnostics
      .filter((diagnostic) => diagnostic.status === 'fail')
      .map((diagnostic) => diagnostic.message),
    ok: summary.fail === 0,
    summary,
  });
}

export function formatRunResult(outcome: SessionOutcome): string {
  return JSON.stringify({
    applied: outcome.applied,
    errors: outcome.errors,
    ok: outcome.ok,
    skipped: outcome.skipped,
    message: outcome.message,
    hint: outcome.hint,
    taskId: outcome.taskId,
    status: outcome.taskStatus,
    timing: outcome.recordTiming
      ? formatTimingJson(outcome.timing, outcome.applyTiming)
      : undefined,
  });
}
