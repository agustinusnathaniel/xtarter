import fs from 'node:fs/promises';
import path from 'node:path';
import { releaseWorkflowTask } from '@tasks/ci/release.js';
import { catVersionTask } from '@tasks/release/cat-version.js';
import { renderReleaseWorkflow } from '@tasks/templates/workflows/release-yml.js';
import { fixtureProfile, withProject } from '@test/helpers/project.js';
import { diffsOf, statusOf } from '@test/helpers/run.js';
import { describe, expect } from 'vite-plus/test';

describe('catVersionTask', () => {
  test('skips release script when it already exists with a different value', async () => {
    await withProject(
      {
        'package.json': JSON.stringify(
          {
            devDependencies: {
              typescript: '^5.3.0',
            },
            name: 'release-conflict',
            scripts: {
              release: 'custom-release',
            },
            type: 'module',
          },
          null,
          2
        ),
      },
      async ({ cwd, profile }) => {
        const status = await statusOf(catVersionTask, cwd, profile);
        const diffs = await diffsOf(catVersionTask, cwd, profile);
        const pkgDiff = diffs.find((d) => d.filepath === 'package.json');

        expect(status).toBe('patch');
        expect(pkgDiff).toBeUndefined();
      }
    );
  });
});

describe('releaseWorkflowTask', () => {
  test('renders tag-push workflow for non-changeset projects', async () => {
    const profile = await fixtureProfile('react-vite-tailwind');
    const result = renderReleaseWorkflow(profile, null);
    expect(result).toContain('tags:');
    expect(result).toContain("- 'v*'");
    expect(result).not.toContain('changesets/action');
  });

  test('renders changeset workflow for projects with .changeset config', async () => {
    await withProject(
      {
        '.changeset/config.json': JSON.stringify({ baseBranch: 'main' }),
        'package.json': JSON.stringify({ name: 'test-pkg', private: true }),
      },
      async ({ profile }) => {
        expect(profile.existing.changeset).toBe(true);

        const result = renderReleaseWorkflow(profile, null);
        expect(result).toContain('changesets/action@v2');
        expect(result).not.toContain('changesets/action@v1');
        expect(result).toContain('pnpm/setup@v3');
        expect(result).toContain('require-lockfile: true');
        expect(result).not.toContain('run: pnpm install');
        expect(result).toContain('version-script: pnpm run version-packages');
        expect(result).toContain('publish-script: pnpm run release');
        expect(result).toContain('id-token: write');
        expect(result).toContain('workflow_dispatch');
      }
    );
  });

  test('detects changeset via @changesets/cli dependency', async () => {
    await withProject(
      {
        'package.json': JSON.stringify({
          devDependencies: {
            '@changesets/cli': '^2.31.0',
          },
          name: 'test-pkg',
        }),
      },
      async ({ profile }) => {
        expect(profile.existing.changeset).toBe(true);
      }
    );
  });
});

describe('releaseWorkflowTask', () => {
  test('quotes the changesets commit message and title once', async () => {
    const profile = await fixtureProfile('node-only');
    const rendered = renderReleaseWorkflow(
      { ...profile, existing: { ...profile.existing, changeset: true } },
      null
    );
    expect(rendered).toContain('commit-message: "chore: version packages"\n');
    expect(rendered).toContain('pr-title: "chore: version packages"\n');
  });

  test('returns skip when existing workflow matches rendered template', async () => {
    await withProject(
      { 'package.json': JSON.stringify({ name: 'test-pkg', private: true }) },
      async ({ cwd, profile }) => {
        const rendered = renderReleaseWorkflow(profile, null);

        await fs.mkdir(path.join(cwd, '.github', 'workflows'), {
          recursive: true,
        });
        await fs.writeFile(
          path.join(cwd, '.github', 'workflows', 'release.yml'),
          rendered
        );

        const status = await statusOf(releaseWorkflowTask, cwd, profile);
        expect(status).toBe('skip');
      }
    );
  });

  test('returns patch when changeset workflow exists with changesets/action but differs', async () => {
    const existing = `name: Release

on:
  push:
    branches:
      - main

jobs:
  release:
    name: Release
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: changesets/action@v1
        with:
          publish: pnpm release
`;

    await withProject(
      {
        '.changeset/config.json': JSON.stringify({ baseBranch: 'main' }),
        '.github/workflows/release.yml': existing,
        'package.json': JSON.stringify({ name: 'test-pkg', private: true }),
      },
      async ({ cwd, profile }) => {
        const status = await statusOf(releaseWorkflowTask, cwd, profile);
        expect(status).toBe('patch');
      }
    );
  });
});

describe('releaseWorkflowTask', () => {
  test('returns conflict when changeset project has non-changeset release job', async () => {
    const existing = `name: Release

on:
  push:
    tags:
      - 'v*'

jobs:
  release:
    runs-on: ubuntu-latest
    steps:
      - run: echo "custom release"
`;

    await withProject(
      {
        '.changeset/config.json': JSON.stringify({ baseBranch: 'main' }),
        '.github/workflows/release.yml': existing,
        'package.json': JSON.stringify({ name: 'test-pkg', private: true }),
      },
      async ({ cwd, profile }) => {
        const status = await statusOf(releaseWorkflowTask, cwd, profile);
        expect(status).toBe('conflict');
      }
    );
  });
});
