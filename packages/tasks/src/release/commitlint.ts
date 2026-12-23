import type { TargetPolicy } from '@/factory/define-task.js';
import { defineTask } from '@/factory/define-task.js';
import { lintTaskDeps } from '@/lint/config-form.js';
import { renderCommitlintConfig } from '@/templates/commitlint-config.js';

const CONFIG_CONVENTIONAL_EXTENDS = /['"]@commitlint\/config-conventional['"]/u;

const commitlintPolicy: TargetPolicy = ({ before }) => {
  if (before === null) {
    return;
  }
  return CONFIG_CONVENTIONAL_EXTENDS.test(before) ? 'skip' : 'conflict';
};

const CONFIG_FILE = {
  extensions: ['.ts', '.js', '.mjs', '.mts', '.cts'],
  filepath: 'commitlint.config',
};

export const commitlintTask = defineTask({
  applicable: () => true,
  deps: lintTaskDeps(
    [
      { depName: '@commitlint/cli', dev: true },
      { depName: '@commitlint/config-conventional', dev: true },
    ],
    () => CONFIG_FILE,
    [
      {
        dep: { depName: '@commitlint/types', dev: true },
        when: (text) => text.includes('@commitlint/types'),
      },
    ]
  ),
  group: 'Release',
  id: 'release/commitlint',
  keywords: [
    'commitlint',
    'commit message',
    'conventional commits',
    'lint commit',
  ],
  label: 'Commitlint config',
  scope: 'root',
  targets: [
    {
      ...CONFIG_FILE,
      kind: 'text',
      policy: commitlintPolicy,
      render: (profile) => renderCommitlintConfig(profile),
    },
  ],
});
