import type { FileDiff, TaskDep } from '@xtarterize/core';
import { readPackageJson, resolvePath, writeFile } from '@xtarterize/core';

/** Whether package.json lacks any of the dependencies. */
export async function hasMissingDeps(
  cwd: string,
  deps: Array<TaskDep>
): Promise<boolean> {
  if (deps.length === 0) {
    return false;
  }
  const pkg = await readPackageJson(cwd);
  return deps.some(
    ({ depName }) =>
      !(pkg?.devDependencies?.[depName] || pkg?.dependencies?.[depName])
  );
}

export function isExecutableFile(filepath: string): boolean {
  return filepath.startsWith('.husky/') || filepath.startsWith('.vite-hooks/');
}

export async function writeTaskDiffs(
  cwd: string,
  diffs: Array<FileDiff>
): Promise<void> {
  for (const diff of diffs) {
    const fullPath = resolvePath(cwd, diff.filepath);
    await writeFile(
      fullPath,
      diff.after,
      isExecutableFile(diff.filepath) ? 0o755 : undefined
    );
  }
}
