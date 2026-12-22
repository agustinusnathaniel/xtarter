import { captureConsole } from '@test/helpers/console.js';
import type { SessionOutcome } from '@xtarterize/app/session.js';
import {
  reportPreflightFailure,
  reportSessionOutcome,
} from '@xtarterize/app/ui/reporter.js';
import type { RuntimeContext } from '@xtarterize/app/utils/runtime.js';
import { afterEach, describe, expect, test } from 'vite-plus/test';

function makeRuntime(overrides: Partial<RuntimeContext> = {}): RuntimeContext {
  return { cwd: '/tmp', format: 'json', quiet: true, ...overrides };
}

function makeDryRunOutcome(
  overrides: Partial<SessionOutcome> = {}
): SessionOutcome {
  return {
    applied: 0,
    diffs: [],
    errors: ['mock/boom: boom', 'mock/bam: bam'],
    kind: 'dry-run',
    ok: false,
    skipped: 0,
    timing: { detectionMs: 0, resolutionMs: 0, resolutionSumMs: 0 },
    ...overrides,
  };
}

afterEach(() => {
  process.exitCode = 0;
});

describe('reporter dry-run JSON', () => {
  test('dry-run with errors carries them in the JSON payload', async () => {
    // Catches the dropped-errors hole: a dry run with failures used to log
    // them via logError but emit a payload with no `errors` key, so the
    // failure was invisible on JSON stdout.
    const { logs } = await captureConsole(() => {
      reportSessionOutcome(makeDryRunOutcome(), makeRuntime());
    });

    expect(logs).toHaveLength(1);
    const parsed = JSON.parse(logs[0]) as {
      errors: Array<string>;
      ok: boolean;
    };
    expect(parsed.ok).toBe(false);
    expect(parsed.errors).toEqual(['mock/boom: boom', 'mock/bam: bam']);
  });

  test('dry-run without errors emits an empty errors array', async () => {
    const { logs } = await captureConsole(() => {
      reportSessionOutcome(
        makeDryRunOutcome({ errors: [], ok: true }),
        makeRuntime()
      );
    });

    expect(logs).toHaveLength(1);
    const parsed = JSON.parse(logs[0]) as {
      errors: Array<string>;
      ok: boolean;
    };
    expect(parsed.ok).toBe(true);
    expect(parsed.errors).toEqual([]);
  });
});

describe('reporter preflight JSON', () => {
  test('preflight failure keeps structured errors with code and hint', async () => {
    // Documents the current contract (spec decision pending): unlike every
    // other JSON envelope whose `errors` are strings, the preflight payload
    // carries structured objects so automation can branch on `code` and
    // surface `hint` without parsing human text. Do not flatten to strings
    // without a spec change; test/integration/json-output/cli.test.ts pins
    // `errors[0].code` on the same shape.
    const { logs } = await captureConsole(() => {
      reportPreflightFailure(
        [
          {
            code: 'MISSING_PACKAGE_JSON',
            hint: 'Run xtarterize init from the root of a JS/TS project.',
            message: 'No package.json found',
          },
        ],
        'json'
      );
    });

    expect(logs).toHaveLength(1);
    const parsed = JSON.parse(logs[0]) as {
      errors: Array<{ code: string; hint?: string; message: string }>;
      ok: boolean;
    };
    expect(parsed.ok).toBe(false);
    expect(parsed.errors).toHaveLength(1);
    expect(parsed.errors[0]?.code).toBe('MISSING_PACKAGE_JSON');
    expect(parsed.errors[0]?.message).toBe('No package.json found');
    expect(parsed.errors[0]?.hint).toBe(
      'Run xtarterize init from the root of a JS/TS project.'
    );
  });
});
