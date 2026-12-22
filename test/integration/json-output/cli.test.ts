// biome-ignore lint/style/noExcessiveLinesPerFile: cli JSON-output journey pins query/init validation in one file matching existing harness; split deferred.
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  captureConsole,
  captureJson,
  captureStreams,
} from '@test/helpers/console.js';
import type { ProjectFileMap } from '@test/helpers/project.js';
import { withProject } from '@test/helpers/project.js';
import { runCli } from '@test/helpers/run.js';
import { withTempDir } from '@test/helpers/temp.js';
import { checkCommand } from '@xtarterize/app/commands/check.js';
import { diffCommand } from '@xtarterize/app/commands/diff.js';
import { doctorCommand } from '@xtarterize/app/commands/doctor.js';
import { initCommand, initProgram } from '@xtarterize/app/commands/init.js';
import { listCommand } from '@xtarterize/app/commands/list.js';
import { queryCommand } from '@xtarterize/app/commands/query.js';
import type { PrompterShape } from '@xtarterize/app/ui/prompter.js';
import { Effect } from 'effect';
import { describe, expect, it, vi } from 'vite-plus/test';

const distCore = vi.hoisted(() => ({
  consola: undefined as typeof import('@xtarterize/core').consola | undefined,
  logError: vi.fn<(message: string) => void>(),
}));

// App sources resolve @xtarterize/core to the built entry, so the terminal
// badge test must observe that instance, not the root tsconfig src mapping
// (same pattern as test/integration/session.test.ts). logError stays
// call-through; only the dist consola handle is exposed.
vi.mock('/packages/core/dist/index.mjs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@xtarterize/core')>();
  distCore.consola = actual.consola;
  distCore.logError.mockImplementation(actual.logError);
  return { ...actual, logError: distCore.logError };
});

const CONFORMANCE_SUMMARY_REGEX = /conformant|Conformance audit/u;
const INVALID_QUERY_LIMIT_REGEX = /Invalid --limit/u;
const INVALID_QUERY_THRESHOLD_REGEX = /Invalid --threshold/u;

const PROJECT_FILES: ProjectFileMap = {
  'package.json': {
    dependencies: { react: '^18.2.0' },
    devDependencies: { typescript: '^5.0.0', vite: '^5.0.0' },
    name: 'json-output-fixture',
    type: 'module',
    version: '1.0.0',
  },
  'tsconfig.json': '{"compilerOptions":{}}\n',
  'vite.config.ts': 'export default {}\n',
};

interface QueryJson {
  count: number;
  ok: boolean;
  query: string;
  results: Array<{ relevance: number; taskId: string }>;
  type: string;
}

/** `query` takes `--json` (not `--format json`), which is what selects the JSON runtime format. */
async function runQueryJson(args: {
  cwd: string;
  limit?: string;
  query: string;
  threshold?: string;
}): Promise<QueryJson> {
  return (await captureJson(async () => {
    await queryCommand.run?.({ args: { ...args, json: true } } as never);
  })) as QueryJson;
}

interface QueryErrorJson {
  error: string;
  ok: boolean;
}

async function captureQueryJsonError(args: {
  cwd: string;
  limit?: string;
  query: string;
  threshold?: string;
}): Promise<QueryErrorJson> {
  return (await captureJson(async () => {
    await queryCommand.run?.({ args: { ...args, json: true } } as never);
  })) as QueryErrorJson;
}

describe('cli json output', () => {
  test('list command emits machine-readable payload', async () => {
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      const output = (await captureJson(async () => {
        await listCommand.run?.({ args: { cwd, json: true } } as never);
      })) as {
        ok: boolean;
        profile: Record<string, unknown>;
        tasks: Array<{ id: string; status: string }>;
      };

      expect(output.ok).toBe(true);
      expect(output.profile).toBeTruthy();
      expect(output.tasks.length).toBeGreaterThan(0);
      expect(typeof output.tasks[0]?.id).toBe('string');
      expect(typeof output.tasks[0]?.status).toBe('string');
    });
  });

  test('check command emits machine-readable payload', async () => {
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      const output = (await captureJson(async () => {
        await checkCommand.run?.({ args: { cwd, json: true } } as never);
      })) as {
        ok: boolean;
        summary: { conformant: number; total: number };
        tasks: Array<{ id: string; status: string }>;
        diagnostics: Array<{ name: string; status: string; message: string }>;
      };

      expect(output.ok).toBe(false);
      // conformant counts only skips, so a predicate flip to `!== 'skip'`
      // would report every applicable task as conformant instead of 0.
      expect(output.summary.conformant).toBe(0);
      // The exact applicable count is not pinned: the registry grows, and a
      // new task applicable to this fixture would break a `toBe(N)` without
      // any behavior change. A non-zero total is all this test needs.
      expect(output.summary.total).toBeGreaterThan(0);
      expect(Array.isArray(output.tasks)).toBe(true);
      expect(Array.isArray(output.diagnostics)).toBe(true);

      expect(process.exitCode).toBe(1);
      process.exitCode = 0;
    });
  });
});

describe('cli json output', () => {
  test('diff command emits machine-readable payload', async () => {
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      const output = (await captureJson(async () => {
        await diffCommand.run?.({ args: { cwd, json: true } } as never);
      })) as {
        ok: boolean;
        summary: { total: number; stats?: { added: number; removed: number } };
        files: Array<{
          filepath: string;
          action: string;
          before?: string;
          after: string;
          stats?: { added: number; removed: number };
          hunks?: Array<{ header: string; added: number; removed: number }>;
        }>;
      };

      expect(output.ok).toBe(false);
      expect(Array.isArray(output.files)).toBe(true);
      if (output.files.length > 0) {
        expect(typeof output.files[0]?.filepath).toBe('string');
        expect(typeof output.files[0]?.after).toBe('string');
      }
    });
  });

  test('diff command exits 1 when pending changes exist', async () => {
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      try {
        await diffCommand.run?.({ args: { cwd, json: true } } as never);
        expect(process.exitCode).toBe(1);
      } finally {
        process.exitCode = 0;
      }
    });
  });

  test('diff command JSON ok field agrees with exit code', async () => {
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      const output = (await captureJson(async () => {
        await diffCommand.run?.({ args: { cwd, json: true } } as never);
      })) as { ok: boolean };
      expect(output.ok).toBe(false);
      expect(process.exitCode).toBe(1);
      process.exitCode = 0;
    });
  });
});

describe('cli json output', () => {
  test('diff --quiet omits the timing section', async () => {
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      try {
        const { logs } = await captureConsole(async () => {
          await diffCommand.run?.({ args: { cwd, quiet: true } } as never);
        });
        expect(logs.join('\n')).not.toContain('Timing');
      } finally {
        process.exitCode = 0;
      }
    });
  });

  test('list --quiet omits the timing section', async () => {
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      try {
        const { logs } = await captureConsole(async () => {
          await listCommand.run?.({ args: { cwd, quiet: true } } as never);
        });
        expect(logs.join('\n')).not.toContain('Timing');
      } finally {
        process.exitCode = 0;
      }
    });
  });
});

describe('cli json output', () => {
  test('init --dry-run --format json implies quiet and keeps stdout machine-readable', async () => {
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      const previousCi = process.env.CI;
      process.env.CI = 'false';
      const prompt = vi.fn();
      const prompter: PrompterShape = {
        confirm: () => {
          prompt();
          return Effect.succeed(null);
        },
        groupMultiselect: () => {
          prompt();
          return Effect.succeed(null);
        },
        multiselect: () => {
          prompt();
          return Effect.succeed(null);
        },
        select: () => {
          prompt();
          return Effect.succeed(null);
        },
      };

      try {
        const output = (await captureJson(async () => {
          await runCli(
            initProgram({ cwd, dryRun: true, format: 'json' }),
            prompter
          );
        })) as {
          files: Array<unknown>;
          ok: boolean;
          summary: { total: number };
        };

        // --format json implies quiet: no profile, plan, or timing text may
        // precede the payload, and the dry run must never prompt.
        expect(prompt).not.toHaveBeenCalled();
        expect(typeof output.ok).toBe('boolean');
        expect(Array.isArray(output.files)).toBe(true);
        expect(typeof output.summary.total).toBe('number');
      } finally {
        if (previousCi === undefined) {
          delete process.env.CI;
        } else {
          process.env.CI = previousCi;
        }
        process.exitCode = 0;
      }
    });
  }, 60_000);
});

it('emits a JSON preflight failure payload on invalid projects', async () => {
  // No .git and no package.json: session.open fails before any command work.
  await withTempDir('xtarterize-json-', async (cwd) => {
    try {
      const output = (await captureJson(async () => {
        await listCommand.run?.({ args: { cwd, json: true } } as never);
      })) as { errors: Array<{ code: string }>; ok: boolean };

      expect(output.ok).toBe(false);
      expect(output.errors.length).toBeGreaterThan(0);
      expect(output.errors[0]?.code).toBe('MISSING_PACKAGE_JSON');
      expect(process.exitCode).toBe(1);
    } finally {
      process.exitCode = 0;
    }
  });
});

it('check --json keeps stdout machine-readable when annotations are enabled', async () => {
  await withProject(PROJECT_FILES, async ({ cwd }) => {
    try {
      const { stderr, stdout } = await captureStreams(async () => {
        await captureJson(async () => {
          await checkCommand.run?.({
            args: { annotations: true, cwd, json: true },
          } as never);
        });
      });

      // Annotations must not pollute the machine-readable stdout stream
      expect(stdout.join('')).not.toContain('::');
      // Annotations are emitted on stderr (parsed by the Actions runner)
      expect(stderr.join('')).toContain('::error');
    } finally {
      process.exitCode = 0;
    }
  });
});

it('check --badge - --json keeps stdout a valid JSON payload', async () => {
  await withProject(PROJECT_FILES, async ({ cwd }) => {
    try {
      const {
        result: output,
        stderr,
        stdout,
      } = await captureStreams(() =>
        captureJson(async () => {
          await checkCommand.run?.({
            args: { badge: '-', cwd, json: true },
          } as never);
        })
      );

      // The badge SVG must not pollute the machine-readable stdout stream
      expect(stdout.join('')).not.toContain('<svg');
      // The badge SVG is emitted on stderr alongside annotations
      expect(stderr.join('')).toContain('<svg');
      expect(typeof output).toBe('object');
    } finally {
      process.exitCode = 0;
    }
  });
});

it('check --badge <file> --json writes the badge and keeps stdout a valid JSON payload', async () => {
  await withProject(PROJECT_FILES, async ({ cwd }) => {
    const badgePath = path.join(cwd, 'conformance.svg');

    try {
      const { result: output, stdout } = await captureStreams(() =>
        captureJson(async () => {
          await checkCommand.run?.({
            args: { badge: badgePath, cwd, json: true },
          } as never);
        })
      );

      // The "Badge written" success message must not break the JSON payload
      expect(stdout.join('')).not.toContain('Badge written');
      expect(typeof output).toBe('object');

      const svg = await fs.readFile(badgePath, 'utf-8');
      expect(svg).toContain('<svg');

      // The badge must carry the numbers the run actually reported. The
      // percentage math and the counts it renders as `N/M` plus the aria-label
      // are covered against fixed expectations in test/ui/badge.test.ts, so this
      // journey only pins the reported counts and the 0% they render to for a
      // fixture with no skipped tasks.
      const summary = (
        output as { summary: { conformant: number; total: number } }
      ).summary;
      expect(svg.startsWith('<svg')).toBe(true);
      expect(svg.endsWith('</svg>')).toBe(true);
      expect(svg).toContain(`${summary.conformant}/${summary.total}`);
      expect(svg).toContain(
        `aria-label="conformance: ${summary.conformant}/${summary.total} (0%)"`
      );
    } finally {
      process.exitCode = 0;
    }
  });
});

it('check --badge <unwritable-path> --json emits the failure envelope on stdout', async () => {
  await withProject(PROJECT_FILES, async ({ cwd }) => {
    const badgePath = path.join(cwd, 'nonexistent-dir', 'badge.svg');

    try {
      const {
        result: logs,
        stderr,
        stdout,
      } = await captureStreams(async () => {
        const { logs } = await captureConsole(async () => {
          await checkCommand.run?.({
            args: { badge: badgePath, cwd, json: true },
          } as never);
        });
        return logs;
      });

      // Exactly one single-line JSON payload may land on stdout: the sealed
      // failure envelope, with no audit summary after it.
      expect(logs).toHaveLength(1);
      expect(stdout.join('')).toBe('');
      expect(stderr.join('')).not.toContain('errno');
      expect(logs[0]).not.toContain('\n');
      const output = JSON.parse(logs[0] ?? '') as {
        badgePath: string;
        error: string;
        errors: Array<string>;
        ok: boolean;
      };
      expect(output.ok).toBe(false);
      expect(output.badgePath).toBe(badgePath);
      expect(output.error).toContain('ENOENT');
      expect(output.errors).toEqual([output.error]);
      expect(process.exitCode).toBe(1);
    } finally {
      process.exitCode = 0;
    }
  });
});

it('check --badge <unwritable-path> seals to a clean terminal error', async () => {
  await withProject(PROJECT_FILES, async ({ cwd }) => {
    const badgePath = path.join(cwd, 'nonexistent-dir', 'badge.svg');
    // The dist consola is silenced under NODE_ENV=test (level -1 in
    // @xtarterize/core); raise it so the terminal error path is observable
    // on stderr.
    const distConsola = distCore.consola;
    const previousConsolaLevel = distConsola?.level;
    if (distConsola) {
      distConsola.level = 3;
    }
    distCore.logError.mockClear();

    try {
      const { stderr, stdout } = await captureStreams(async () => {
        await checkCommand.run?.({
          args: { badge: badgePath, cwd },
        } as never);
      });

      const stdoutText = stdout.join('');
      const stderrText = stderr.join('');
      expect(stdoutText).not.toContain('<svg');
      expect(stdoutText).not.toContain('Conformance audit');
      expect(stderrText).toContain('Failed to write badge');
      expect(stderrText).not.toContain('errno');
      expect(distCore.logError).toHaveBeenCalledWith(
        expect.stringContaining(`Failed to write badge to ${badgePath}:`)
      );
      expect(process.exitCode).toBe(1);
    } finally {
      if (distConsola && previousConsolaLevel !== undefined) {
        distConsola.level = previousConsolaLevel;
      }
      process.exitCode = 0;
    }
  });
});

it('check --badge - keeps stdout a clean SVG and routes the audit to stderr', async () => {
  await withProject(PROJECT_FILES, async ({ cwd }) => {
    try {
      const { stderr, stdout } = await captureStreams(async () => {
        await checkCommand.run?.({
          args: { badge: '-', cwd },
        } as never);
      });

      const stdoutText = stdout.join('');
      const stderrText = stderr.join('');
      expect(stdoutText.startsWith('<svg')).toBe(true);
      // Nothing may follow the SVG on stdout - the audit goes to stderr.
      expect(stdoutText.endsWith('</svg>')).toBe(true);
      expect(stdoutText).not.toContain('Conformance audit');
      // In CI, quiet mode is auto-enabled so the audit section is skipped and
      // only the summary line is printed - but it must land on stderr, never
      // after the SVG on stdout.
      expect(stderrText).toMatch(CONFORMANCE_SUMMARY_REGEX);
    } finally {
      process.exitCode = 0;
    }
  });
});

describe('query command json output', () => {
  test('query --limit returns at most N results', async () => {
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      try {
        const unfiltered = await runQueryJson({
          cwd,
          query: 'ci with linting',
        });
        const limited = await runQueryJson({
          cwd,
          limit: '3',
          query: 'ci with linting',
        });

        expect(limited.type).toBe('query');
        expect(limited.query).toBe('ci with linting');
        // The query scores more tasks than the limit, so capping is binding
        // and --limit keeps the highest-relevance ones.
        expect(unfiltered.count).toBeGreaterThan(3);
        expect(limited.count).toBe(3);
        expect(limited.results.map((result) => result.taskId)).toEqual(
          unfiltered.results.slice(0, 3).map((result) => result.taskId)
        );
      } finally {
        process.exitCode = 0;
      }
    });
  }, 60_000);

  test('query --threshold drops low-relevance results', async () => {
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      try {
        const unfiltered = await runQueryJson({
          cwd,
          query: 'ci with linting',
        });
        const filtered = await runQueryJson({
          cwd,
          query: 'ci with linting',
          threshold: '0.5',
        });

        expect(unfiltered.count).toBeGreaterThan(filtered.count);
        expect(filtered.count).toBeGreaterThan(0);
        for (const result of filtered.results) {
          expect(result.relevance).toBeGreaterThan(0.5);
        }
      } finally {
        process.exitCode = 0;
      }
    });
  }, 60_000);

  test('query --json success payload carries ok:true like every other JSON envelope', async () => {
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      try {
        const output = await runQueryJson({
          cwd,
          query: 'ci with linting',
        });

        // Without ok:true, generic `if (!payload.ok)` automation treats a
        // successful query as a failure; failures already emit ok:false.
        expect(output.ok).toBe(true);
        expect(output.type).toBe('query');
      } finally {
        process.exitCode = 0;
      }
    });
  }, 60_000);
});

describe('query command json validation', () => {
  test('query --json with invalid limit emits a machine-readable error', async () => {
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      try {
        const output = await captureQueryJsonError({
          cwd,
          limit: '0',
          query: 'ci with linting',
        });

        expect(output.ok).toBe(false);
        expect(output.error).toMatch(INVALID_QUERY_LIMIT_REGEX);
        expect(process.exitCode).toBe(1);
      } finally {
        process.exitCode = 0;
      }
    });
  }, 60_000);

  test('query --json with invalid threshold emits a machine-readable error', async () => {
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      try {
        const output = await captureQueryJsonError({
          cwd,
          query: 'ci with linting',
          threshold: '2',
        });

        expect(output.ok).toBe(false);
        expect(output.error).toMatch(INVALID_QUERY_THRESHOLD_REGEX);
        expect(process.exitCode).toBe(1);
      } finally {
        process.exitCode = 0;
      }
    });
  }, 60_000);

  test('query with invalid limit keeps the human message in terminal mode', async () => {
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      const errorSpy = vi
        .spyOn(console, 'error')
        .mockImplementation(() => undefined);
      try {
        await queryCommand.run?.({
          args: { cwd, limit: '0', query: 'ci with linting' },
        } as never);

        expect(errorSpy).toHaveBeenCalledTimes(1);
        expect(String(errorSpy.mock.calls[0]?.[0])).toMatch(
          INVALID_QUERY_LIMIT_REGEX
        );
        expect(process.exitCode).toBe(1);
      } finally {
        errorSpy.mockRestore();
        process.exitCode = 0;
      }
    });
  }, 60_000);
});

describe('init --compose threshold json validation', () => {
  test('init --json with invalid threshold and --compose emits a machine-readable error', async () => {
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      try {
        const output = (await captureJson(async () => {
          await initCommand.run?.({
            args: {
              compose: 'ci with linting',
              cwd,
              json: true,
              threshold: 'abc',
            },
          } as never);
        })) as { error: string; ok: boolean };

        expect(output.ok).toBe(false);
        expect(output.error).toMatch(INVALID_QUERY_THRESHOLD_REGEX);
        expect(process.exitCode).toBe(1);
      } finally {
        process.exitCode = 0;
      }
    });
  }, 60_000);

  test('init --json with out-of-range threshold and --compose emits a machine-readable error', async () => {
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      try {
        const output = (await captureJson(async () => {
          await initCommand.run?.({
            args: {
              compose: 'ci with linting',
              cwd,
              json: true,
              threshold: '2',
            },
          } as never);
        })) as { error: string; ok: boolean };

        expect(output.ok).toBe(false);
        expect(output.error).toMatch(INVALID_QUERY_THRESHOLD_REGEX);
        expect(process.exitCode).toBe(1);
      } finally {
        process.exitCode = 0;
      }
    });
  }, 60_000);

  test('init --json with empty threshold and --compose emits a machine-readable error', async () => {
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      try {
        const output = (await captureJson(async () => {
          await initCommand.run?.({
            args: {
              compose: 'ci with linting',
              cwd,
              json: true,
              threshold: '',
            },
          } as never);
        })) as { error: string; ok: boolean };

        expect(output.ok).toBe(false);
        expect(output.error).toMatch(INVALID_QUERY_THRESHOLD_REGEX);
        expect(process.exitCode).toBe(1);
      } finally {
        process.exitCode = 0;
      }
    });
  }, 60_000);
});

describe('init --compose threshold terminal validation', () => {
  test('init with invalid threshold and --compose keeps the human message in terminal mode', async () => {
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      const errorSpy = vi
        .spyOn(console, 'error')
        .mockImplementation(() => undefined);
      try {
        await initCommand.run?.({
          args: { compose: 'ci with linting', cwd, threshold: 'abc' },
        } as never);

        expect(errorSpy).toHaveBeenCalledTimes(1);
        expect(String(errorSpy.mock.calls[0]?.[0])).toMatch(
          INVALID_QUERY_THRESHOLD_REGEX
        );
        expect(process.exitCode).toBe(1);
      } finally {
        errorSpy.mockRestore();
        process.exitCode = 0;
      }
    });
  }, 60_000);

  test('init with out-of-range threshold and --compose keeps the human message in terminal mode', async () => {
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      const errorSpy = vi
        .spyOn(console, 'error')
        .mockImplementation(() => undefined);
      try {
        await initCommand.run?.({
          args: { compose: 'ci with linting', cwd, threshold: '-0.5' },
        } as never);

        expect(errorSpy).toHaveBeenCalledTimes(1);
        expect(String(errorSpy.mock.calls[0]?.[0])).toMatch(
          INVALID_QUERY_THRESHOLD_REGEX
        );
        expect(process.exitCode).toBe(1);
      } finally {
        errorSpy.mockRestore();
        process.exitCode = 0;
      }
    });
  }, 60_000);

  test('init --threshold without --compose is ignored', async () => {
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      try {
        const output = (await captureJson(async () => {
          await initCommand.run?.({
            args: { cwd, dryRun: true, json: true, threshold: 'abc' },
          } as never);
        })) as {
          error?: string;
          files: Array<unknown>;
          ok: boolean;
          summary: { total: number };
        };

        // Ignored, so the normal dry-run payload — not a validation error.
        expect(output.error).toBeUndefined();
        expect(Array.isArray(output.files)).toBe(true);
        expect(typeof output.summary.total).toBe('number');
      } finally {
        process.exitCode = 0;
      }
    });
  }, 60_000);
});

describe('format json flag parity', () => {
  test('check --format json emits the same machine-readable payload as --json', async () => {
    // Catches the flag-parity hole: check rejected `--format json` with
    // "Unknown option" and empty stdout, so uniform `--format json`
    // automation crashed on `JSON.parse(stdout)`.
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      try {
        const output = (await captureJson(async () => {
          await checkCommand.run?.({
            args: { cwd, format: 'json' },
          } as never);
        })) as {
          diagnostics: Array<unknown>;
          errors: Array<string>;
          ok: boolean;
          summary: { conformant: number; total: number };
          tasks: Array<unknown>;
        };

        expect(typeof output.ok).toBe('boolean');
        expect(Array.isArray(output.tasks)).toBe(true);
        expect(Array.isArray(output.diagnostics)).toBe(true);
        expect(Array.isArray(output.errors)).toBe(true);
        expect(process.exitCode).toBe(1);
      } finally {
        process.exitCode = 0;
      }
    });
  }, 60_000);
});

describe('format json flag parity', () => {
  test('list --format json emits the same machine-readable payload as --json', async () => {
    // Catches the flag-parity hole: list rejected `--format json` with
    // "Unknown option" and empty stdout, breaking uniform automation.
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      try {
        const output = (await captureJson(async () => {
          await listCommand.run?.({
            args: { cwd, format: 'json' },
          } as never);
        })) as {
          errors: Array<string>;
          ok: boolean;
          tasks: Array<{ id: string }>;
        };

        expect(output.ok).toBe(true);
        expect(Array.isArray(output.tasks)).toBe(true);
        expect(output.tasks.length).toBeGreaterThan(0);
        expect(typeof output.tasks[0]?.id).toBe('string');
      } finally {
        process.exitCode = 0;
      }
    });
  });
});

describe('format json flag parity', () => {
  test('query --format json emits the same machine-readable payload as --json', async () => {
    // Catches the flag-parity hole: query rejected `--format json` with
    // "Unknown option" and empty stdout, breaking uniform automation.
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      try {
        const output = (await captureJson(async () => {
          await queryCommand.run?.({
            args: { cwd, format: 'json', query: 'ci with linting' },
          } as never);
        })) as {
          count: number;
          ok: boolean;
          query: string;
          type: string;
        };

        expect(output.ok).toBe(true);
        expect(output.type).toBe('query');
        expect(output.query).toBe('ci with linting');
      } finally {
        process.exitCode = 0;
      }
    });
  }, 60_000);
});

describe('format json flag parity', () => {
  test('doctor --format json emits the same machine-readable payload as --json', async () => {
    // Catches the flag-parity hole: doctor rejected `--format json` with
    // "Unknown option" and empty stdout, breaking uniform automation.
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      try {
        const output = (await captureJson(async () => {
          await doctorCommand.run?.({
            args: { cwd, format: 'json' },
          } as never);
        })) as {
          diagnostics: Array<unknown>;
          errors: Array<string>;
          ok: boolean;
        };

        expect(typeof output.ok).toBe('boolean');
        expect(Array.isArray(output.diagnostics)).toBe(true);
        expect(Array.isArray(output.errors)).toBe(true);
      } finally {
        process.exitCode = 0;
      }
    });
  }, 60_000);
});

describe('format json flag parity', () => {
  test('check, list, query, and doctor declare the --format flag they honor', () => {
    // Catches the declaration hole: the runtime already honored
    // `--format json` via `resolveRuntimeContext`, but citty rejected it as
    // "Unknown option" because the flag was missing from `args`, leaving
    // stdout empty so `JSON.parse(stdout)` crashed in automation.
    for (const command of [
      checkCommand,
      listCommand,
      queryCommand,
      doctorCommand,
    ]) {
      expect(command.args?.format).toMatchObject({ type: 'string' });
    }
  });
});

describe('query missing query json output', () => {
  test('query query is optional so JSON mode reaches the machine-readable envelope', () => {
    // Catches the stdout-contract hole: a required positional makes citty
    // print help to stdout in JSON mode (`query --format json` without a
    // query), so `JSON.parse(stdout)` crashes. Marking the arg optional lets
    // the missing-query guard emit the sealed
    // `{ error, errors, ok:false }` envelope instead, matching `add taskId`.
    expect(queryCommand.args?.query).toMatchObject({
      required: false,
      type: 'positional',
    });
  });

  test('query without query in JSON mode emits a machine-readable error', async () => {
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      try {
        const output = (await captureJson(async () => {
          await queryCommand.run?.({
            args: { cwd, json: true },
          } as never);
        })) as { error: string; errors: Array<string>; ok: boolean };

        expect(output.ok).toBe(false);
        expect(output.error).toMatch(/Query required/u);
        expect(output.errors).toEqual([output.error]);
        expect(process.exitCode).toBe(1);
      } finally {
        process.exitCode = 0;
      }
    });
  });

  test('query without query with --format json emits a machine-readable error', async () => {
    await withProject(PROJECT_FILES, async ({ cwd }) => {
      try {
        const output = (await captureJson(async () => {
          await queryCommand.run?.({
            args: { cwd, format: 'json' },
          } as never);
        })) as { error: string; errors: Array<string>; ok: boolean };

        expect(output.ok).toBe(false);
        expect(output.error).toMatch(/Query required/u);
        expect(output.errors).toEqual([output.error]);
        expect(process.exitCode).toBe(1);
      } finally {
        process.exitCode = 0;
      }
    });
  });
});

// Spawned-bin harness for the invocation guard, modeled on
// test/integration/sigint.test.ts: the guard lives in the built entry's
// citty plugin setup and calls process.exit, so only a real subprocess can
// observe stdout/stderr/exit. Requires apps/xtarterize/dist/index.mjs built
// from current src.
const GUARD_CLI_ENTRY = fileURLToPath(
  new URL('../../../apps/xtarterize/dist/index.mjs', import.meta.url)
);

interface SpawnedCliResult {
  code: number | null;
  stderr: string;
  stdout: string;
}

function runBuiltCli(
  cwd: string,
  args: Array<string>
): Promise<SpawnedCliResult> {
  return new Promise((resolve, reject) => {
    const env = { ...process.env, NO_COLOR: '1' };
    // CI forces quiet mode in clack; an undefined entry is omitted from
    // the spawned environment (sigint.test.ts pattern).
    env.CI = undefined;
    const child = spawn(process.execPath, [GUARD_CLI_ENTRY, ...args], {
      cwd,
      env,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout?.setEncoding('utf8');
    child.stderr?.setEncoding('utf8');
    child.stdout?.on('data', (chunk: string) => {
      stdout += chunk;
    });
    child.stderr?.on('data', (chunk: string) => {
      stderr += chunk;
    });
    child.on('error', reject);
    child.on('exit', (code) => {
      resolve({ code, stderr, stdout });
    });
  });
}

async function runGuardCase(args: Array<string>): Promise<SpawnedCliResult> {
  let result: SpawnedCliResult | undefined;
  await withTempDir('xtarterize-guard-json-', async (cwd) => {
    await fs.writeFile(
      path.join(cwd, 'package.json'),
      JSON.stringify({ name: 'guard-json-fixture', version: '1.0.0' })
    );
    result = await runBuiltCli(cwd, args);
  });
  if (result === undefined) {
    throw new Error('Spawned CLI produced no result');
  }
  return result;
}

function expectGuardEnvelope(result: SpawnedCliResult): {
  error: string;
  errors: Array<string>;
  ok: boolean;
} {
  expect(
    result.stdout.trim().length,
    `Expected a sealed JSON envelope on stdout\nstdout:\n${result.stdout}\nstderr:\n${result.stderr}`
  ).toBeGreaterThan(0);
  const payload = JSON.parse(result.stdout) as {
    error: string;
    errors: Array<string>;
    ok: boolean;
  };
  expect(payload.ok).toBe(false);
  expect(typeof payload.error).toBe('string');
  expect(payload.error.length).toBeGreaterThan(0);
  expect(Array.isArray(payload.errors)).toBe(true);
  expect(payload.errors.length).toBeGreaterThan(0);
  for (const line of payload.errors) {
    expect(typeof line).toBe('string');
  }
  expect(payload.error).toBe(payload.errors.join('\n'));
  return payload;
}

describe('invocation guard json output', () => {
  test('check --bogusflag --json seals the guard error to stdout', async () => {
    const result = await runGuardCase(['check', '--bogusflag', '--json']);
    expect(result.code).toBe(1);
    expectGuardEnvelope(result);
    expect(result.stderr).toContain('Unknown option --bogusflag');
  }, 30_000);

  test('check --bogusflag --format json seals the guard error to stdout', async () => {
    const result = await runGuardCase([
      'check',
      '--bogusflag',
      '--format',
      'json',
    ]);
    expect(result.code).toBe(1);
    expectGuardEnvelope(result);
    expect(result.stderr).toContain('Unknown option --bogusflag');
  }, 30_000);

  test('check --bogusflag --format=json seals the guard error to stdout', async () => {
    const result = await runGuardCase([
      'check',
      '--bogusflag',
      '--format=json',
    ]);
    expect(result.code).toBe(1);
    expectGuardEnvelope(result);
    expect(result.stderr).toContain('Unknown option --bogusflag');
  }, 30_000);

  test('chek --json seals the unknown-command error to stdout', async () => {
    const result = await runGuardCase(['chek', '--json']);
    expect(result.code).toBe(1);
    expectGuardEnvelope(result);
    expect(result.stderr).toContain('Unknown command "chek"');
  }, 30_000);

  test('check --bogusflag without JSON intent keeps stdout empty', async () => {
    const result = await runGuardCase(['check', '--bogusflag']);
    expect(result.code).toBe(1);
    expect(result.stdout).toBe('');
    expect(result.stderr).toContain('Unknown option --bogusflag');
  }, 30_000);
});
