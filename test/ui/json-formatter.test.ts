import type { SessionOutcome } from '@xtarterize/app/session.js';
import {
  formatCheckResult,
  formatDoctorResult,
  formatListResult,
  formatQueryResult,
  formatRunResult,
} from '@xtarterize/app/ui/json-formatter.js';
import { describe, expect, test } from 'vite-plus/test';

describe('json-formatter envelope', () => {
  test('check result carries ok and errors', () => {
    // Catches envelope drift: check payloads had ok but no `errors` key.
    const parsed = JSON.parse(
      formatCheckResult({
        diagnostics: [{ message: 'boom', name: 'tool', status: 'fail' }],
        statuses: new Map(),
        tasks: [],
      })
    ) as { errors: Array<string>; ok: boolean };

    expect(parsed.ok).toBe(false);
    expect(parsed.errors).toContain('boom');
  });

  test('check result emits an empty errors array on success', () => {
    const parsed = JSON.parse(
      formatCheckResult({ diagnostics: [], statuses: new Map(), tasks: [] })
    ) as { errors: Array<string>; ok: boolean };

    expect(parsed.ok).toBe(true);
    expect(parsed.errors).toEqual([]);
  });

  test('list result carries ok and errors', () => {
    const parsed = JSON.parse(
      formatListResult({
        profile: {
          bundler: 'vite',
          framework: 'react',
          packageManager: 'pnpm',
          typescript: true,
        },
        statuses: new Map(),
        tasks: [],
      })
    ) as { errors: Array<string>; ok: boolean };

    expect(parsed.ok).toBe(true);
    expect(parsed.errors).toEqual([]);
  });

  test('query result carries ok and errors', () => {
    const parsed = JSON.parse(
      formatQueryResult({ query: 'lint', results: [] })
    ) as { errors: Array<string>; ok: boolean };

    expect(parsed.ok).toBe(true);
    expect(parsed.errors).toEqual([]);
  });
});

describe('json-formatter doctor/run envelope', () => {
  test('doctor result carries ok and errors', () => {
    const failed = JSON.parse(
      formatDoctorResult(
        [{ message: 'missing tool', name: 'tool', status: 'fail' }],
        { fail: 1, pass: 0, total: 1, warn: 0 }
      )
    ) as { errors: Array<string>; ok: boolean };
    expect(failed.ok).toBe(false);
    expect(failed.errors).toEqual(['missing tool']);

    const passed = JSON.parse(
      formatDoctorResult([], { fail: 0, pass: 1, total: 1, warn: 0 })
    ) as { errors: Array<string>; ok: boolean };
    expect(passed.ok).toBe(true);
    expect(passed.errors).toEqual([]);
  });

  test('run result keeps its ok and errors envelope', () => {
    const outcome: SessionOutcome = {
      applied: 1,
      diffs: [],
      errors: [],
      kind: 'apply',
      ok: true,
      skipped: 0,
      timing: { detectionMs: 0, resolutionMs: 0, resolutionSumMs: 0 },
    };
    const parsed = JSON.parse(formatRunResult(outcome)) as {
      errors: Array<string>;
      ok: boolean;
    };
    expect(parsed.ok).toBe(true);
    expect(parsed.errors).toEqual([]);
  });
});
