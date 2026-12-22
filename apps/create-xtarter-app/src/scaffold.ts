import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readdir, rename, rm } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import { logWarn } from '@xtarterize/core/plain';

import type { TemplateConfig } from '@/templates/registry';
import type { PackageManager } from '@/types';
import { initializeGit, isGitInstalled } from '@/utils/git';
import { installDependencies } from '@/utils/install';
import { cleanCIConfigs, modifyPackageJson } from '@/utils/modify-package';

export interface ScaffoldOptions {
  cleanCI: boolean;
  force?: boolean;
  initGit: boolean;
  packageManager: PackageManager;
  projectName: string;
  projectPath: string;
  ref?: string;
  /** Skip download step - use when projectPath already has template files */
  skipDownload?: boolean;
  template: TemplateConfig;
}

export interface ScaffoldResult {
  ciCleaned: boolean;
  dependenciesInstalled: boolean;
  gitInitialized: boolean;
  packageManager: PackageManager;
  projectName: string;
  projectPath: string;
  template: TemplateConfig;
}

/**
 * Refuse a non-empty target directory unless `--force` is set. Nothing is
 * deleted here: `scaffoldProject` replaces the contents once the template has
 * been downloaded.
 */
export async function prepareProjectDir(
  projectName: string,
  projectPath: string,
  force?: boolean
): Promise<void> {
  if (!existsSync(projectPath)) {
    return;
  }

  const files = await readdir(projectPath);
  if (files.length === 0) {
    return;
  }

  if (force) {
    logWarn(
      `Directory "${projectPath}" exists and is not empty. Overwriting...`
    );
    return;
  }

  throw notEmptyError(projectName);
}

function notEmptyError(projectName: string): Error {
  return new Error(
    `Directory "${projectName}" already exists and is not empty. Use --force to overwrite.`
  );
}

/**
 * Download the template, then replace whatever the directory holds with it.
 * A failed download leaves the directory as it was. Staging sits inside the
 * target, so this needs no write access to its parent and never crosses file
 * systems.
 */
async function replaceWithTemplate(
  projectPath: string,
  source: { ref?: string; template: TemplateConfig }
): Promise<void> {
  const stagingPath = await mkdtemp(join(projectPath, '.create-xtarter-app-'));
  try {
    const { downloadTemplateFiles } = await import('@/utils/download');
    await downloadTemplateFiles({ ...source, targetPath: stagingPath });

    for (const entry of await readdir(projectPath)) {
      if (entry !== basename(stagingPath)) {
        await rm(join(projectPath, entry), { force: true, recursive: true });
      }
    }
    for (const entry of await readdir(stagingPath)) {
      await rename(join(stagingPath, entry), join(projectPath, entry));
    }
  } finally {
    await rm(stagingPath, { force: true, recursive: true }).catch(() => {});
  }
}

/**
 * Run all post-download scaffold steps: modify package.json, clean CI/CD,
 * install dependencies, and initialize git.
 * Returns a report of what happened.
 */
export async function scaffoldProject(
  options: ScaffoldOptions
): Promise<ScaffoldResult> {
  const {
    projectName,
    projectPath,
    template,
    packageManager,
    cleanCI,
    force,
    initGit,
    ref,
    skipDownload,
  } = options;

  const createdDir = !existsSync(projectPath);
  await mkdir(projectPath, { recursive: true });

  try {
    if (!skipDownload) {
      if (!force && (await readdir(projectPath)).length > 0) {
        throw notEmptyError(projectName);
      }
      await replaceWithTemplate(projectPath, { ref, template });
    }

    await modifyPackageJson({
      projectName,
      projectPath,
    });

    if (cleanCI) {
      await cleanCIConfigs({ projectPath });
    }

    await installDependencies({
      packageManager,
      projectPath,
    });

    let gitInitialized = false;
    if (initGit) {
      const installed = await isGitInstalled();
      if (installed) {
        gitInitialized = await initializeGit({ projectPath });
      } else {
        logWarn('Git is not installed. Skipping git initialization.');
      }
    }

    return {
      ciCleaned: cleanCI,
      dependenciesInstalled: true,
      gitInitialized,
      packageManager,
      projectName,
      projectPath,
      template,
    };
  } catch (error) {
    if (createdDir) {
      logWarn('Scaffold failed. Cleaning up...');
      await rm(projectPath, { force: true, recursive: true }).catch(() => {});
    }
    throw error;
  }
}

export function resolveProjectPath(name: string): {
  projectName: string;
  projectPath: string;
} {
  if (!name) {
    throw new Error('Project name is required');
  }
  if (name === '.') {
    const cwd = resolve(process.cwd());
    return { projectName: basename(cwd) || 'app', projectPath: cwd };
  }
  const projectPath = resolve(process.cwd(), name);
  return { projectName: name, projectPath };
}
