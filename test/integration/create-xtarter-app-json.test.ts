import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { promisify } from 'node:util';
import { withTempDir } from '@test/helpers/temp.js';
import { describe, expect, test } from 'vite-plus/test';

const execFileAsync = promisify(execFile);
const CLI = path.resolve('apps/create-xtarter-app/dist/cli.mjs');

/**
 * A template tarball laid out like GitHub's. It carries its own `pnpm`, which
 * the CLI runs before the one on PATH, so nothing is really installed.
 */
async function createTemplate(dir: string): Promise<Buffer> {
  const bin = path.join(dir, 'template', 'node_modules', '.bin');
  await fs.mkdir(bin, { recursive: true });
  await fs.writeFile(path.join(dir, 'template', 'package.json'), '{}');
  await fs.writeFile(
    path.join(bin, 'pnpm'),
    '#!/bin/sh\necho "install progress"\n',
    { mode: 0o755 }
  );
  const archive = path.join(dir, 'template.tgz');
  await execFileAsync('tar', ['czf', archive, '-C', dir, 'template']);
  return fs.readFile(archive);
}

describe('create-xtarter-app --json', () => {
  test('prints only the result on stdout and install output on stderr', async () => {
    await withTempDir('cxa-json-', async (dir) => {
      const template = await createTemplate(dir);
      const server = http.createServer((_request, response) => {
        response.end(template);
      });
      await new Promise<void>((resolve) => {
        server.listen(0, '127.0.0.1', resolve);
      });
      try {
        const { port } = server.address() as AddressInfo;
        const { stderr, stdout } = await execFileAsync(
          process.execPath,
          [CLI, 'app', '--yes', '--json', '--no-git'],
          {
            cwd: dir,
            env: {
              ...process.env,
              GIGET_GITHUB_URL: `http://127.0.0.1:${port}`,
              XDG_CACHE_HOME: path.join(dir, 'cache'),
            },
          }
        );

        expect(stderr).toContain('install progress');
        expect(JSON.parse(stdout)).toMatchObject({
          dependenciesInstalled: true,
          success: true,
        });
      } finally {
        server.close();
      }
    });
  }, 30_000);
});
