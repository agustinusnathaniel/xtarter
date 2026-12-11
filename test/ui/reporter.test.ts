import { captureConsole } from '@test/helpers/console.js';
import type { SessionOutcome } from '@xtarterize/app/session.js';
import {
  reportCommandFailure,
  reportSessionOutcome,
} from '@xtarterize/app/ui/reporter.js';
import type { RuntimeContext } from '@xtarterize/app/utils/runtime.js';
import { describe, expect, test, vi } from 'vite-plus/test';

function makeRuntime(overrides: Partial<RuntimeContext> = {}): RuntimeContext {
  return { cwd: '/tmp', format: 'json', quiet: true, ...overrides };
}

function makeDryRunOutcome(
  overrides: Partial<SessionOutcome> = {}
): SessionOutcome {
  return {
    applied: 0,
    diffs: [],
    dryRunFailures: 2,
    errors: ['mock/boom: boom', 'mock/bam: bam'],
    kind: 'dry-run',
    ok: false,
    skipped: 0,
    timing: { detectionMs: 0, resolutionMs: 0, resolutionSumMs: 0 },
    ...overrides,
  };
}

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
        makeDryRunOutcome({ dryRunFailures: 0, errors: [], ok: true }),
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

describe('reporter cancelled JSON', () => {
  test('cancelled emits one JSON object instead of the human log line', async () => {
    // Catches the cancelled hole: JSON mode used to call logInfo with no
    // JSON branch, leaving stdout with no parseable object.
    const outcome: SessionOutcome = {
      applied: 0,
      diffs: [],
      errors: [],
      kind: 'cancelled',
      message: 'Cancelled',
      ok: true,
      skipped: 0,
      timing: { detectionMs: 0, resolutionMs: 0, resolutionSumMs: 0 },
    };
    const { logs } = await captureConsole(() => {
      reportSessionOutcome(outcome, makeRuntime());
    });

    expect(logs).toHaveLength(1);
    const parsed = JSON.parse(logs[0]) as {
      cancelled: boolean;
      errors: Array<string>;
      message: string;
      ok: boolean;
    };
    expect(parsed.ok).toBe(false);
    expect(parsed.cancelled).toBe(true);
    expect(parsed.message).toBe('Cancelled');
    expect(parsed.errors).toEqual([]);
  });
});

describe('reportCommandFailure JSON', () => {
  test('failure with a single error gains an errors array', async () => {
    // Catches the envelope drift: { error } payloads spread then ok:false
    // had no `errors` key for generic `payload.errors` automation.
    const savedExitCode = process.exitCode;
    try {
      const { logs } = await captureConsole(() => {
        reportCommandFailure(true, { error: 'boom' }, () => {});
      });

      expect(logs).toHaveLength(1);
      const parsed = JSON.parse(logs[0]) as {
        error: string;
        errors: Array<string>;
        ok: boolean;
      };
      expect(parsed.ok).toBe(false);
      expect(parsed.error).toBe('boom');
      expect(parsed.errors).toEqual(['boom']);
      expect(process.exitCode).toBe(1);
    } finally {
      process.exitCode = savedExitCode;
    }
  });

  test('command failure keeps the human message in terminal mode', async () => {
    const savedExitCode = process.exitCode;
    const terminal = vi.fn();
    try {
      const { logs } = await captureConsole(() => {
        reportCommandFailure(false, { error: 'boom' }, terminal);
      });

      expect(logs).toHaveLength(0);
      expect(terminal).toHaveBeenCalledTimes(1);
      expect(process.exitCode).toBe(1);
    } finally {
      process.exitCode = savedExitCode;
    }
  });
});
