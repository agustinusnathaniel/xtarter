import { captureConsole, captureJson } from '@test/helpers/console.js';
import type { ProjectFileMap } from '@test/helpers/project.js';
import { withProject } from '@test/helpers/project.js';
import { run } from '@test/helpers/run.js';
import { initCommand } from '@xtarterize/app/commands/init.js';
import { listCommand } from '@xtarterize/app/commands/list.js';
import { openRuntime } from '@xtarterize/app/session.js';
import {
  resolveRuntimeContext,
  validateFormat,
} from '@xtarterize/app/utils/runtime.js';
import { describe, expect, test, vi } from 'vite-plus/test';

const PROJECT_FILES: ProjectFileMap = {
  'package.json': {
    dependencies: { react: '^18.2.0' },
    devDependencies: { typescript: '^5.0.0', vite: '^5.0.0' },
    name: 'format-validation-fixture',
    type: 'module',
    version: '1.0.0',
  },
};

const FORMAT_ERROR = 'Invalid --format "yaml": expected "terminal" or "json"';

describe('format validation', () => {
  test('valid values keep exact current behavior', () => {
    expect(validateFormat(undefined)).toEqual({ format: 'terminal' });
    expect(validateFormat('terminal')).toEqual({ format: 'terminal' });
    expect(validateFormat('json')).toEqual({ format: 'json' });
    expect(resolveRuntimeContext({ format: 'json' }).format).toBe('json');
  });

  test('invalid values produce the exact error', () => {
    expect(validateFormat('yaml')).toEqual({ error: FORMAT_ERROR });
    expect(validateFormat('JSON')).toEqual({
      error: 'Invalid --format "JSON": expected "terminal" or "json"',
    });
    expect(validateFormat('jsno')).toEqual({
      error: 'Invalid --format "jsno": expected "terminal" or "json"',
    });
  });
});

describe('format validation surfacing', () => {
  test('openRuntime reports invalid --format as a JSON envelope even without --json', async () => {
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      const errorSpy = vi
        .spyOn(console, 'error')
        .mockImplementation(() => undefined);
      try {
        const { logs, result } = await captureConsole(() =>
          run(openRuntime({ cwd, format: 'yaml' }))
        );
        expect(result).toBeNull();
        expect(process.exitCode).toBe(1);
        expect(errorSpy).not.toHaveBeenCalled();
        expect(logs).toHaveLength(1);
        const parsed = JSON.parse(logs[0] ?? '') as {
          error: string;
          ok: boolean;
        };
        expect(parsed.ok).toBe(false);
        expect(parsed.error).toBe(FORMAT_ERROR);
      } finally {
        errorSpy.mockRestore();
        process.exitCode = 0;
      }
    });
  });

  test('openRuntime reports invalid --format as a JSON envelope', async () => {
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      try {
        const { logs, result } = await captureConsole(() =>
          run(openRuntime({ cwd, format: 'yaml', json: true }))
        );
        expect(result).toBeNull();
        expect(process.exitCode).toBe(1);
        expect(logs).toHaveLength(1);
        const parsed = JSON.parse(logs[0] ?? '') as {
          error: string;
          ok: boolean;
        };
        expect(parsed.ok).toBe(false);
        expect(parsed.error).toBe(FORMAT_ERROR);
      } finally {
        process.exitCode = 0;
      }
    });
  });
});

describe('format validation cli', () => {
  test('list --format bogus without --json exits non-zero with a JSON envelope', async () => {
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      const errorSpy = vi
        .spyOn(console, 'error')
        .mockImplementation(() => undefined);
      try {
        const { logs } = await captureConsole(async () => {
          await listCommand.run?.({ args: { cwd, format: 'bogus' } } as never);
        });
        expect(process.exitCode).toBe(1);
        expect(errorSpy).not.toHaveBeenCalled();
        expect(logs).toHaveLength(1);
        const parsed = JSON.parse(logs[0] ?? '') as {
          error: string;
          ok: boolean;
        };
        expect(parsed.ok).toBe(false);
        expect(parsed.error).toContain('Invalid --format "bogus"');
      } finally {
        errorSpy.mockRestore();
        process.exitCode = 0;
      }
    });
  });

  test('list --format bogus --json exits non-zero with a JSON envelope', async () => {
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      try {
        const output = (await captureJson(async () => {
          await listCommand.run?.({
            args: { cwd, format: 'bogus', json: true },
          } as never);
        })) as { error: string; ok: boolean };
        expect(output.ok).toBe(false);
        expect(output.error).toContain('Invalid --format "bogus"');
        expect(process.exitCode).toBe(1);
      } finally {
        process.exitCode = 0;
      }
    });
  });

  test('list --format bogus alone seals to stdout JSON', async () => {
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      try {
        const output = (await captureJson(async () => {
          await listCommand.run?.({
            args: { cwd, format: 'bogus' },
          } as never);
        })) as { error: string; ok: boolean };
        expect(output.ok).toBe(false);
        expect(output.error).toContain('Invalid --format "bogus"');
        expect(process.exitCode).toBe(1);
      } finally {
        process.exitCode = 0;
      }
    });
  });
});

describe('init threshold errors follow --format', () => {
  test('init --compose x --threshold abc --format terminal reports human text', async () => {
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      const errorSpy = vi
        .spyOn(console, 'error')
        .mockImplementation(() => undefined);
      try {
        const { logs } = await captureConsole(async () => {
          await initCommand.run?.({
            args: {
              compose: 'x',
              cwd,
              format: 'terminal',
              threshold: 'abc',
            },
          } as never);
        });
        expect(logs).toEqual([]);
        expect(errorSpy).toHaveBeenCalledWith(
          expect.stringContaining('Invalid --threshold "abc"')
        );
        expect(process.exitCode).toBe(1);
      } finally {
        errorSpy.mockRestore();
        process.exitCode = 0;
      }
    });
  });

  test('init --compose x --threshold abc --format yaml seals to stdout JSON', async () => {
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      try {
        const output = (await captureJson(async () => {
          await initCommand.run?.({
            args: {
              compose: 'x',
              cwd,
              format: 'yaml',
              threshold: 'abc',
            },
          } as never);
        })) as { error: string; ok: boolean };
        expect(output.ok).toBe(false);
        expect(output.error).toContain('Invalid --threshold "abc"');
        expect(process.exitCode).toBe(1);
      } finally {
        process.exitCode = 0;
      }
    });
  });
});
