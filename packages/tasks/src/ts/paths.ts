import type { ProjectProfile } from '@xtarterize/core';

import type { TargetPolicy } from '@/factory/define-task.js';
import { defineTask } from '@/factory/define-task.js';
import { getCompilerOptions } from '@/ts/utils.js';

function getPathStatus(
  content: string | null,
  profile: ProjectProfile
): 'missing' | 'match' | 'mismatch' {
  const options = getCompilerOptions(content);
  if (!options) {
    return 'missing';
  }
  const paths = options.paths;
  if (typeof paths !== 'object' || paths === null || Array.isArray(paths)) {
    return 'missing';
  }
  const alias = (paths as Record<string, unknown>)['@/*'];
  const validTargets =
    profile.bundler === 'nextjs' ? ['./*', './src/*'] : ['./src/*'];
  const hasValidAlias =
    Array.isArray(alias) &&
    alias.some((entry) => validTargets.includes(entry as string));

  if (profile.bundler === 'nextjs') {
    return hasValidAlias ? 'match' : 'mismatch';
  }

  if (!hasValidAlias) {
    return 'mismatch';
  }
  // `paths` resolve from `baseUrl` when it is set, so only the project root
  // keeps the alias pointing at `./src`.
  const { baseUrl } = options;
  return baseUrl === undefined || baseUrl === '.' ? 'match' : 'mismatch';
}

/**
 * ADR-010 three states: a missing alias projects `patch`, a valid alias
 * projects `skip`, and anything else projects `conflict` so an existing alias
 * is never silently overwritten. `baseUrl` is never written: `paths` work
 * without it, and TypeScript 7 rejects it.
 */
const pathsPolicy: TargetPolicy = ({ before }, profile) => {
  if (before === null) {
    return;
  }
  const status = getPathStatus(before, profile);
  if (status === 'match') {
    return 'skip';
  }
  if (status === 'missing') {
    return 'patch';
  }
  return 'conflict';
};

export const pathsTask = defineTask({
  applicable: (profile) => profile.typescript,
  group: 'TypeScript',
  id: 'ts/paths',
  keywords: [
    'path aliases',
    'import paths',
    '@ alias',
    'module resolution',
    'tsconfig',
  ],
  label: 'tsconfig - path aliases',
  scope: 'package',
  targets: [
    {
      filepath: 'tsconfig.json',
      incoming: (_cwd, profile) => ({
        compilerOptions: {
          paths: {
            '@/*': [profile.bundler === 'nextjs' ? './*' : './src/*'],
          },
        },
      }),
      kind: 'jsonMerge',
      policy: pathsPolicy,
    },
  ],
});
