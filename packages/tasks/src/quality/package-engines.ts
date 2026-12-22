import type { PackageManager, ProjectProfile } from '@xtarterize/core';
import { ProcessRunner, readPackageJson, toTaskEffect } from '@xtarterize/core';
import { mergeJson } from '@xtarterize/patchers';
import { Duration, Effect } from 'effect';
import type { PackageJson } from 'pkg-types';

import { defineTask } from '@/factory/define-task.js';

const TASK_ID = 'quality/package-engines';

// pnpm/setup cannot install pnpm below v11
const MIN_PNPM_VERSION = 11;

const COREPACK_MANAGERS: ReadonlyArray<PackageManager> = ['pnpm', 'yarn'];

/**
 * The exact version to pin beside a new `devEngines.packageManager`. Corepack
 * up to 0.35, which Node 24 shipped with, fails every pnpm and Yarn command in
 * a project that has the range without a `packageManager` field.
 */
function installedVersion(
  cwd: string,
  pm: PackageManager
): Effect.Effect<string | null, never, ProcessRunner> {
  return Effect.gen(function* () {
    const runner = yield* ProcessRunner;
    const { exitCode, stdout } = yield* runner.run(pm, ['--version'], {
      cwd,
      timeout: Duration.seconds(10),
    });
    const version = stdout.trim();
    const major = Number(/^(?<major>\d+)\.\d+\.\d+/u.exec(version)?.[1]);
    const usable = pm === 'pnpm' ? major >= MIN_PNPM_VERSION : major > 0;
    return exitCode === 0 && usable ? version : null;
  }).pipe(Effect.orElseSucceed(() => null));
}

/** The `packageManager` field to add, or null to leave the file's own choice. */
function resolvePin(
  cwd: string,
  pkg: PackageJson,
  pm: PackageManager
): Effect.Effect<string | null, never, ProcessRunner> {
  const settled = pkg.packageManager ?? pkg.devEngines?.packageManager;
  return settled || !COREPACK_MANAGERS.includes(pm)
    ? Effect.succeed(null)
    : installedVersion(cwd, pm);
}

function minimumVersion(
  pkg: PackageJson,
  pm: PackageManager,
  pin: string | null
): string {
  // format: "pnpm@11.8.0" or "npm@10.8.0"
  const authored = pkg.packageManager?.split('@')[1];
  if (authored) {
    return authored;
  }
  return pm === 'pnpm' ? `${MIN_PNPM_VERSION}` : (pin ?? '10');
}

/**
 * The change patch merges the existing package.json first so authored
 * devEngines values win over the recommended ones.
 */
function withDevEngines(
  pkg: PackageJson,
  profile: ProjectProfile,
  pin: string | null
): object {
  const pm = profile.packageManager;
  return mergeJson(pkg, {
    ...(pin && { packageManager: `${pm}@${pin}` }),
    devEngines: {
      packageManager: {
        name: pm,
        version: `>=${minimumVersion(pkg, pm, pin)}`,
      },
      runtime: { name: 'node', version: `>=${profile.nodeVersion}` },
    },
  });
}

export const packageEnginesTask = defineTask({
  applicable: () => true,
  configTargets: ['package.json'],
  group: 'Quality',
  id: TASK_ID,
  keywords: [
    'devEngines',
    'engines',
    'node version',
    'package manager',
    'pnpm',
    'runtime',
  ],
  label: 'devEngines in package.json',
  scope: 'root',
  targets: (cwd, profile) =>
    Effect.gen(function* () {
      const pkg =
        (yield* toTaskEffect(TASK_ID, () => readPackageJson(cwd))) ?? {};
      const pin = yield* resolvePin(cwd, pkg, profile.packageManager);
      return [
        {
          change: () => withDevEngines(pkg, profile, pin),
          kind: 'packageJson' as const,
        },
      ];
    }),
});
