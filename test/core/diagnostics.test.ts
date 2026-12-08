import fs from 'node:fs/promises';
import path from 'node:path';
import { fixtureDir } from '@test/helpers/project.js';
import { processRunnerLayer, runWith } from '@test/helpers/run.js';
import { withTempDir } from '@test/helpers/temp.js';
import { ProcessError, runDiagnostics } from '@xtarterize/core';
import { Effect } from 'effect';
import { describe, expect } from 'vite-plus/test';

type DiagnosticGroupId = 'configuration' | 'environment' | 'project' | 'tools';

/**
 * Stub ProcessRunner: known tools report an installed version, so diagnostics
 * do not depend on host binaries. Unknown commands act like a missing binary.
 */
const processRunner = processRunnerLayer((command) => {
  if (command === 'git') {
    return Effect.succeed({
      exitCode: 0,
      stderr: '',
      stdout: 'git version 2.43.0',
    });
  }
  if (command === 'tsc') {
    return Effect.succeed({
      exitCode: 0,
      stderr: '',
      stdout: 'Version 5.3.0',
    });
  }
  if (command === 'oxlint') {
    return Effect.succeed({
      exitCode: 0,
      stderr: '',
      stdout: 'oxlint version 1.0.0',
    });
  }
  if (command === 'oxfmt') {
    return Effect.succeed({
      exitCode: 0,
      stderr: '',
      stdout: 'oxfmt version 1.0.0',
    });
  }
  return Effect.fail(
    new ProcessError({ message: `Command "${command}" not found` })
  );
});

async function checksFor(cwd: string, group: DiagnosticGroupId) {
  const { groups } = await runWith(
    processRunner,
    runDiagnostics(cwd, { groups: [group] })
  );
  return groups.flatMap((entry) => entry.checks);
}

describe('runDiagnostics environment group', () => {
  test('returns Node.js and Git checks', async () => {
    const checks = await checksFor(
      fixtureDir('react-vite-tailwind'),
      'environment'
    );
    const nodeCheck = checks.find((c) => c.name === 'Node.js');
    const gitCheck = checks.find((c) => c.name === 'Git');

    expect(nodeCheck).toBeDefined();
    expect(nodeCheck?.message).toContain('Node.js');
    expect(gitCheck).toBeDefined();
  });
});

describe('runDiagnostics project group', () => {
  test('returns project structure checks', async () => {
    const checks = await checksFor(
      fixtureDir('react-vite-tailwind'),
      'project'
    );
    expect(checks.length).toBeGreaterThan(0);

    const lockfileCheck = checks.find((c) => c.name === 'Lockfile');
    expect(lockfileCheck).toBeDefined();

    // TypeScript is in fixture deps
    const tsCheck = checks.find((c) => c.name === 'TypeScript config');
    expect(tsCheck).toBeDefined();
  });

  test('returns fewer checks for minimal project', async () => {
    const checks = await checksFor(fixtureDir('node-only'), 'project');
    expect(checks.length).toBeGreaterThan(0);
  });
});

describe('runDiagnostics configuration group', () => {
  test('passes for clean project', async () => {
    const checks = await checksFor(
      fixtureDir('react-vite-tailwind'),
      'configuration'
    );
    expect(checks.some((c) => c.status === 'pass')).toBe(true);
  });
});

describe('runDiagnostics tools group', () => {
  test('returns checks for tools in package.json', async () => {
    const checks = await checksFor(fixtureDir('react-vite-tailwind'), 'tools');
    // TypeScript is in devDependencies
    const tsCheck = checks.find((c) => c.name.includes('TypeScript'));
    expect(tsCheck).toBeDefined();
  });

  test('reports Oxlint and Oxfmt installation when declared (Vite+ lint stack is otherwise unchecked)', async () => {
    await withTempDir('xtarterize-oxlint-', async (tmpDir) => {
      await createConflictPkg(
        tmpDir,
        {},
        { oxfmt: '^1.0.0', oxlint: '^1.0.0', typescript: '^5.0.0' }
      );
      const checks = await checksFor(tmpDir, 'tools');
      const oxlintCheck = checks.find((c) => c.name === 'Oxlint installation');
      const oxfmtCheck = checks.find((c) => c.name === 'Oxfmt installation');
      expect(oxlintCheck).toBeDefined();
      expect(oxlintCheck?.status).toBe('pass');
      expect(oxfmtCheck).toBeDefined();
      expect(oxfmtCheck?.status).toBe('pass');
    });
  });
});

describe('runDiagnostics', () => {
  test('returns every group in canonical order with a matching summary', async () => {
    const { groups, summary } = await runWith(
      processRunner,
      runDiagnostics(fixtureDir('react-vite-tailwind'))
    );

    expect(groups.map((group) => group.title)).toEqual([
      'Environment',
      'Tools',
      'Project',
      'Configuration',
    ]);

    const checks = groups.flatMap((group) => group.checks);
    expect(summary.total).toBe(checks.length);
    expect(summary.pass).toBe(checks.filter((c) => c.status === 'pass').length);
    expect(summary.warn).toBe(checks.filter((c) => c.status === 'warn').length);
    expect(summary.fail).toBe(checks.filter((c) => c.status === 'fail').length);
  });
});

// ---------------------------------------------------------------------------
// Edge cases (merged from diagnostics-edge-cases.test.ts): the stub above is
// a superset of that suite's git-only stub (it additionally reports a tsc
// version), and `checksFor` is identical, so these assertions run unchanged.
// ---------------------------------------------------------------------------

function createPkg(
  dir: string,
  content: Record<string, unknown>
): Promise<void> {
  return fs.writeFile(path.join(dir, 'package.json'), JSON.stringify(content));
}

/** Build the package.json used by conflict-detection tests. */
function createConflictPkg(
  dir: string,
  deps: Record<string, string> = {},
  devDeps: Record<string, string> = {}
): Promise<void> {
  return createPkg(dir, {
    dependencies: deps,
    devDependencies: devDeps,
    name: 'test',
    version: '1.0.0',
  });
}

describe('runDiagnostics environment group with engine edge cases', () => {
  const currentMajor = Number.parseInt(
    process.version.slice(1).split('.')[0],
    10
  );

  test('handles missing engines.node without error', async () => {
    await withTempDir('xtarterize-diag-', async (tmpDir) => {
      await createPkg(tmpDir, { name: 'test', version: '1.0.0' });
      const checks = await checksFor(tmpDir, 'environment');
      const nodeCheck = checks.find((c) => c.name === 'Node.js');
      expect(nodeCheck).toBeDefined();
      // no engine constraint → always pass
      expect(nodeCheck?.status).toBe('pass');
    });
  });

  test('correctly handles ">=16 <20" range', async () => {
    await withTempDir('xtarterize-diag-', async (tmpDir) => {
      await createPkg(tmpDir, {
        engines: { node: '>=16 <20' },
        name: 'test',
        version: '1.0.0',
      });
      const checks = await checksFor(tmpDir, 'environment');
      const nodeCheck = checks.find((c) => c.name === 'Node.js');
      expect(nodeCheck).toBeDefined();
      // engineMajor should be 16 (first numeric segment), not NaN
      expect(nodeCheck?.status).toBe(currentMajor >= 16 ? 'pass' : 'warn');
    });
  });

  test('handles "^20.0.0-rc" prerelease range', async () => {
    await withTempDir('xtarterize-diag-', async (tmpDir) => {
      await createPkg(tmpDir, {
        engines: { node: '^20.0.0-rc' },
        name: 'test',
        version: '1.0.0',
      });
      const checks = await checksFor(tmpDir, 'environment');
      const nodeCheck = checks.find((c) => c.name === 'Node.js');
      expect(nodeCheck).toBeDefined();
      // engineMajor should be 20 (not NaN from "-rc")
      expect(nodeCheck?.status).toBe(currentMajor >= 20 ? 'pass' : 'warn');
    });
  });
});

describe('runDiagnostics configuration group unsupported tools', () => {
  test('warns once that ESLint is unsupported and linting is skipped', async () => {
    await withTempDir('xtarterize-conflict-', async (tmpDir) => {
      await createConflictPkg(
        tmpDir,
        {},
        {
          '@biomejs/biome': '^1.0.0',
          eslint: '^8.0.0',
        }
      );
      const checks = await checksFor(tmpDir, 'configuration');
      const warnings = checks.filter((c) => c.status === 'warn');
      expect(warnings).toHaveLength(1);
      expect(warnings[0].name).toBe('Unsupported tools');
      expect(warnings[0].message).toContain('ESLint found');
      expect(warnings[0].message).toContain('skips the linting tasks');
    });
  });

  test('detects Prettier from its config file alone', async () => {
    await withTempDir('xtarterize-conflict-', async (tmpDir) => {
      await createConflictPkg(tmpDir, {}, { '@biomejs/biome': '^1.0.0' });
      await fs.writeFile(path.join(tmpDir, '.prettierrc'), '{}');
      const checks = await checksFor(tmpDir, 'configuration');
      const warnings = checks.filter((c) => c.status === 'warn');
      expect(warnings).toHaveLength(1);
      expect(warnings[0].message).toContain('Prettier found');
      expect(warnings[0].message).toContain('skips the formatting tasks');
    });
  });
});

describe('runDiagnostics configuration group no-conflict edge cases', () => {
  test('passes when only Biome is present (no conflict)', async () => {
    await withTempDir('xtarterize-conflict-', async (tmpDir) => {
      await createConflictPkg(tmpDir, {}, { '@biomejs/biome': '^1.0.0' });
      const checks = await checksFor(tmpDir, 'configuration');
      const passCheck = checks.find((c) => c.status === 'pass');
      expect(passCheck).toBeDefined();
      expect(checks.filter((c) => c.status === 'warn')).toHaveLength(0);
    });
  });

  test('passes when none of Biome, ESLint, Prettier are present', async () => {
    await withTempDir('xtarterize-conflict-', async (tmpDir) => {
      await createConflictPkg(tmpDir, {}, { typescript: '^5.0.0' });
      const checks = await checksFor(tmpDir, 'configuration');
      const passCheck = checks.find((c) => c.status === 'pass');
      expect(passCheck).toBeDefined();
      expect(checks.filter((c) => c.status === 'warn')).toHaveLength(0);
    });
  });

  test('produces one warning naming both when ESLint and Prettier are present', async () => {
    await withTempDir('xtarterize-conflict-', async (tmpDir) => {
      await createConflictPkg(
        tmpDir,
        {},
        {
          '@biomejs/biome': '^1.0.0',
          eslint: '^8.0.0',
          prettier: '^3.0.0',
        }
      );
      const checks = await checksFor(tmpDir, 'configuration');
      const warnings = checks.filter((c) => c.status === 'warn');
      expect(warnings).toHaveLength(1);
      expect(warnings[0].message).toContain('ESLint and Prettier found');
      expect(warnings[0].message).toContain(
        'skips the linting and formatting tasks'
      );
    });
  });
});
