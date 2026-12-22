import { exec } from 'tinyexec';

import type { PackageManager } from '@/types';
import { PACKAGE_MANAGERS } from '@/types';
import { runStep } from '@/utils/run-step';

const VALID_PACKAGE_MANAGERS: ReadonlySet<PackageManager> = new Set(
  PACKAGE_MANAGERS
);

export interface InstallOptions {
  packageManager: PackageManager;
  projectPath: string;
}

export async function installDependencies({
  packageManager,
  projectPath,
}: InstallOptions): Promise<void> {
  if (!VALID_PACKAGE_MANAGERS.has(packageManager)) {
    throw new Error(
      `Invalid package manager: "${packageManager}". Must be one of: ${[...VALID_PACKAGE_MANAGERS].join(', ')}`
    );
  }

  await runStep(
    'install',
    [
      `Installing dependencies with ${packageManager}...`,
      'Failed to install dependencies',
    ],
    async (logger) => {
      const result = await exec(packageManager, ['install'], {
        nodeOptions: {
          cwd: projectPath,
          // The install output goes to stderr: stdout carries the `--json` result.
          stdio: ['inherit', 2, 2],
        },
      });

      if (result.exitCode !== 0) {
        throw new Error(
          `${packageManager} install failed with exit code ${result.exitCode}`
        );
      }

      logger.success('Dependencies installed successfully');
    }
  );
}
