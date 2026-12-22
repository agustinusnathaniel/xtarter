import type { SessionOutcome } from '@xtarterize/app/session.js';
import {
  checkPayload,
  diffPayload,
  doctorPayload,
  listPayload,
  queryPayload,
  runPayload,
} from '@xtarterize/app/ui/json-payloads.js';
import type { FileDiff } from '@xtarterize/core';
import { describe, expect, test } from 'vite-plus/test';

const failedCheck = {
  message: 'boom',
  name: 'tool',
  status: 'fail',
} as const;

function makeOutcome(overrides: Partial<SessionOutcome> = {}): SessionOutcome {
  return {
    applied: 1,
    diffs: [],
    errors: [],
    kind: 'apply',
    ok: true,
    skipped: 0,
    timing: { detectionMs: 0, resolutionMs: 0, resolutionSumMs: 0 },
    ...overrides,
  };
}

describe('report payloads', () => {
  test('check fails on a failed diagnostic and lists it', () => {
    expect(
      checkPayload({ diagnostics: [failedCheck], tasks: [] })
    ).toMatchObject({ errors: ['boom'], ok: false });
    expect(checkPayload({ diagnostics: [], tasks: [] })).toMatchObject({
      errors: [],
      ok: true,
    });
  });

  test('list and query always succeed with no errors', () => {
    const profile = {
      bundler: 'vite',
      framework: 'react',
      packageManager: 'pnpm',
      typescript: true,
    } as never;
    expect(listPayload({ profile, tasks: [] })).toMatchObject({
      errors: [],
      ok: true,
    });
    expect(
      queryPayload({ query: 'lint', results: [], statuses: new Map() })
    ).toMatchObject({ errors: [], ok: true });
  });

  test('doctor fails on a failed check and lists it', () => {
    expect(
      doctorPayload([failedCheck], { fail: 1, pass: 0, total: 1, warn: 0 })
    ).toMatchObject({ errors: ['boom'], ok: false });
    expect(
      doctorPayload([], { fail: 0, pass: 1, total: 1, warn: 0 })
    ).toMatchObject({ errors: [], ok: true });
  });
});

describe('run payloads', () => {
  test('a blocked run keeps its message and remediation hint', () => {
    const message = 'Task "mock/task" conflicts with existing configuration';
    const hint = 'Resolve the conflict manually, then re-run to apply.';
    expect(
      runPayload(
        makeOutcome({
          applied: 0,
          errors: [message],
          hint,
          kind: 'blocked',
          message,
          ok: false,
          taskId: 'mock/task',
          taskStatus: 'conflict',
        })
      )
    ).toMatchObject({
      errors: [message],
      hint,
      message,
      ok: false,
      status: 'conflict',
      taskId: 'mock/task',
    });
  });

  test('timing appears only when the run recorded it', () => {
    expect(runPayload(makeOutcome()).timing).toBeUndefined();
    expect(
      runPayload(makeOutcome({ recordTiming: true })).timing
    ).toMatchObject({ detectionMs: 0 });
  });
});

describe('diff payloads', () => {
  const diff: FileDiff = {
    after: '',
    before: null,
    filepath: 'biome.json',
    stats: { added: 10, removed: 0 },
  };

  test('no pending changes is ok, with an empty file list', () => {
    expect(diffPayload([], [])).toMatchObject({
      errors: [],
      files: [],
      ok: true,
      summary: { total: 0 },
    });
  });

  test('pending changes are listed and are not ok', () => {
    expect(diffPayload([diff], [])).toMatchObject({
      errors: [],
      files: [{ action: 'create', filepath: 'biome.json' }],
      ok: false,
      summary: { stats: { added: 10, removed: 0 }, total: 1 },
    });
  });

  test('tasks that failed to resolve are errors, not silence', () => {
    expect(diffPayload([], ['Failed to check mock/boom: boom'])).toMatchObject({
      errors: ['Failed to check mock/boom: boom'],
      ok: false,
      summary: { failures: 1 },
    });
  });
});
