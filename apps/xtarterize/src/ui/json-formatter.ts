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

export interface TaskJson {
  checkError?: string;
  group: string;
  id: string;
  label: string;
  status: TaskStatus;
}

export function formatTaskList(tasks: Array<ResolvedTask>): Array<TaskJson> {
  return tasks.map(({ error, status, task }) => ({
    ...(error === undefined ? {} : { checkError: error }),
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
    ...(timing ? { timing } : {}),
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
    ...(timing ? { timing } : {}),
  });
}

interface QueryResultOptions {
  query: string;
  results: Array<InquiryResult>;
  statuses?: Map<string, TaskStatus>;
}

export function formatQueryResult(options: QueryResultOptions): string {
  const { results, query, statuses } = options;
  const data: Record<string, unknown> = {
    count: results.length,
    errors: [],
    ok: true,
    query,
    results: results.map((r) => ({
      group: r.task.group,
      label: r.task.label,
      relevance: r.relevance,
      signals: r.signals,
      status: statuses?.get(r.taskId) ?? 'new',
      taskId: r.taskId,
    })),
    type: 'query',
  };
  return JSON.stringify(data);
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
  const result: Record<string, unknown> = {
    applied: outcome.applied,
    errors: outcome.errors,
    ok: outcome.ok,
    skipped: outcome.skipped,
  };
  if (outcome.message !== undefined) {
    result.message = outcome.message;
  }
  if (outcome.hint !== undefined) {
    result.hint = outcome.hint;
  }
  if (outcome.taskId !== undefined) {
    result.taskId = outcome.taskId;
  }
  if (outcome.taskStatus !== undefined) {
    result.status = outcome.taskStatus;
  }
  if (outcome.recordTiming) {
    result.timing = formatTimingJson(outcome.timing, outcome.applyTiming);
  }
  return JSON.stringify(result);
}
