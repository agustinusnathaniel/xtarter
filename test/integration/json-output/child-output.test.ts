import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { withProject } from '@test/helpers/project.js';
import { describe, expect, test } from 'vite-plus/test';

const CLI = path.resolve('apps/xtarterize/dist/index.mjs');

describe('output of the tools a run starts', () => {
  // Spawned because the child writes to the real file descriptors, which an
  // in-process console capture never sees.
  test('goes to stderr, so --json stdout stays one JSON line', async () => {
    await withProject(
      {
        'package.json': {
          devDependencies: { typescript: '^5.0.0' },
          name: 'child-output-fixture',
          type: 'module',
          version: '1.0.0',
        },
      },
      async ({ cwd }) => {
        // The runner looks here before PATH, so the real npx never runs.
        const bin = path.join(cwd, 'node_modules', '.bin');
        await fs.mkdir(bin, { recursive: true });
        await fs.writeFile(
          path.join(bin, 'npx'),
          '#!/bin/sh\necho "progress from the skills CLI"\n',
          { mode: 0o755 }
        );
        const result = spawnSync(
          process.execPath,
          [CLI, 'add', 'agent/skills-install', '--json', '--cwd', cwd],
          { encoding: 'utf8' }
        );

        expect(result.stderr).toContain('progress from the skills CLI');
        expect(JSON.parse(result.stdout)).toMatchObject({
          applied: 1,
          ok: true,
        });
      }
    );
  }, 30_000);
});
