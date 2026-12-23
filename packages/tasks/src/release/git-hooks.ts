import type { ProjectProfile } from '@xtarterize/core';
import { fileExists, readPackageJson, resolvePath } from '@xtarterize/core';
import type { PackageManagerName } from 'nypm';
import { dlxCommand, runScriptCommand } from 'nypm';
import type { PackageJson } from 'pkg-types';

import type { TargetPolicy, TaskTarget } from '@/factory/define-task.js';
import { defineTask } from '@/factory/define-task.js';
import {
  filterMissingScripts,
  hasInstalledDependency,
  toScriptsMap,
  toScriptsPatch,
} from '@/factory/scripts.js';

const HOOK_NAMES = [
  'commit-msg',
  'prepare-commit-msg',
  'pre-commit',
  'pre-push',
] as const;

type HookName = (typeof HOOK_NAMES)[number];

const CANDIDATES = [{ script: 'prepare', value: 'husky' }];

// Husky and Vite+ both put `node_modules/.bin` on the PATH of a hook.
const COMMIT_MSG_HOOK = 'commitlint --edit "$1"\n';

const NO_LINT_STAGED = '# no-op: lint-staged is not installed\nexit 0\n';
const NO_WIZARD = '# no-op: no commit wizard detected\nexit 0\n';

const PACKAGE_MANAGERS: Array<PackageManagerName> = [
  'npm',
  'pnpm',
  'yarn',
  'bun',
];

/**
 * Hooks xtarterize wrote itself and may replace: placeholders for a tool that
 * was missing, and what earlier versions wrote, which ran tools the project
 * did not have. The project may have changed package manager since.
 */
const REPLACEABLE_HOOKS = new Set([
  NO_LINT_STAGED,
  NO_WIZARD,
  ...PACKAGE_MANAGERS.flatMap((pm) => [
    `${dlxCommand(pm, 'commitlint', { short: true })} --edit $1\n`,
    `${dlxCommand(pm, 'biome', { short: true })} check --write\n`,
    `exec < /dev/tty && ${runScriptCommand(pm, 'cz')} --hook || true\n`,
  ]),
]);

function preCommitHook(
  pkg: PackageJson | null,
  profile: ProjectProfile
): string {
  if (profile.vitePlus) {
    return 'vp staged\n';
  }
  const pm = profile.packageManager;
  return hasInstalledDependency(pkg, 'lint-staged')
    ? `${dlxCommand(pm, 'lint-staged', { short: true })}\n`
    : NO_LINT_STAGED;
}

function prePushHook(profile: ProjectProfile): string {
  const pm = profile.packageManager;
  if (profile.monorepoTool === 'turbo') {
    return `${runScriptCommand(pm, 'check:turbo')}\n`;
  }
  if (profile.typescript) {
    return `${runScriptCommand(pm, 'typecheck')} && ${runScriptCommand(pm, 'test')}\n`;
  }
  return `${runScriptCommand(pm, 'test')}\n`;
}

function prepareCommitMsgHook(pkg: PackageJson | null): string {
  const wizard = hasInstalledDependency(pkg, 'czg')
    ? 'czg'
    : hasInstalledDependency(pkg, 'commitizen') && 'cz';
  if (!wizard) {
    return NO_WIZARD;
  }
  return `# Only a plain \`git commit\` in a terminal opens the wizard. Git sets $2 when
# there is already a message, such as from -m, a merge, or an amend.
if [ -z "$2" ] && (: < /dev/tty) 2> /dev/null; then
  ${wizard} --hook < /dev/tty || true
fi
`;
}

function renderHookContents(
  pkg: PackageJson | null,
  profile: ProjectProfile
): Record<HookName, string> {
  return {
    'commit-msg': COMMIT_MSG_HOOK,
    'pre-commit': preCommitHook(pkg, profile),
    'pre-push': prePushHook(profile),
    'prepare-commit-msg': prepareCommitMsgHook(pkg),
  };
}

function hookFilepath(profile: ProjectProfile, name: HookName): string {
  return profile.vitePlus ? `.vite-hooks/${name}` : `.husky/${name}`;
}

async function allHooksExist(
  cwd: string,
  profile: ProjectProfile
): Promise<boolean> {
  for (const name of HOOK_NAMES) {
    if (!(await fileExists(resolvePath(cwd, hookFilepath(profile, name))))) {
      return false;
    }
  }
  return true;
}

function hookTarget(options: {
  content: string;
  name: HookName;
  policy: TargetPolicy;
  profile: ProjectProfile;
}): TaskTarget {
  return {
    filepath: hookFilepath(options.profile, options.name),
    kind: 'text',
    policy: options.policy,
    render: () => options.content,
  };
}

export const gitHooksTask = defineTask({
  applicable: () => true,
  configTargets: [
    '.husky/commit-msg',
    '.husky/prepare-commit-msg',
    '.husky/pre-commit',
    '.husky/pre-push',
  ],
  deps: (diffs, { profile }) => [
    ...(profile.vitePlus ? [] : [{ depName: 'husky', dev: true }]),
    ...(diffs.some(({ after }) => after === COMMIT_MSG_HOOK)
      ? [{ depName: '@commitlint/cli', dev: true }]
      : []),
  ],
  group: 'Release',
  id: 'release/git-hooks',
  keywords: [
    'git hooks',
    'hooks',
    'husky',
    'pre-commit',
    'commit-msg',
    'prepare-commit-msg',
    'commitizen',
    'czg',
    'quality gates',
  ],
  label: 'Git hooks (commit-msg, prepare-commit-msg, pre-commit, pre-push)',
  scope: 'root',
  targets: async (cwd, profile) => {
    const pkg = await readPackageJson(cwd);
    const [hooksExist, contents] = await Promise.all([
      allHooksExist(cwd, profile),
      renderHookContents(pkg, profile),
    ]);
    const missingScripts = filterMissingScripts(
      toScriptsMap((pkg?.scripts as Record<string, unknown> | undefined) ?? {}),
      CANDIDATES
    );
    const forceNew =
      !(profile.vitePlus || hooksExist) &&
      missingScripts.length === CANDIDATES.length &&
      !hasInstalledDependency(pkg, 'husky');
    const filePolicy: TargetPolicy = ({ after, before }) => {
      if (before !== null) {
        return before !== after && REPLACEABLE_HOOKS.has(before)
          ? 'patch'
          : 'skip';
      }
      return forceNew ? undefined : 'patch';
    };
    const targets: Array<TaskTarget> = HOOK_NAMES.map((name) =>
      hookTarget({ content: contents[name], name, policy: filePolicy, profile })
    );
    if (!profile.vitePlus) {
      targets.push({
        change: () => toScriptsPatch(missingScripts),
        kind: 'packageJson',
        policy: () => (forceNew ? 'new' : undefined),
      });
    }
    return targets;
  },
});
