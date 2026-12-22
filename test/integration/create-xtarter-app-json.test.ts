import { execFile, spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs/promises';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { text } from 'node:stream/consumers';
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

/** Run the built CLI with no stdin, so a prompt could never be answered. */
async function runJson(dir: string, args: Array<string>) {
  const template = await createTemplate(dir);
  const server = http.createServer((_request, response) => {
    response.end(template);
  });
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', resolve);
  });
  try {
    const { port } = server.address() as AddressInfo;
    const running = spawn(process.execPath, [CLI, '--json', ...args], {
      cwd: dir,
      env: {
        ...process.env,
        GIGET_GITHUB_URL: `http://127.0.0.1:${port}`,
        XDG_CACHE_HOME: path.join(dir, 'cache'),
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const [stdout, stderr, [code]] = await Promise.all([
      text(running.stdout),
      text(running.stderr),
      once(running, 'close'),
    ]);
    return { code, stderr, stdout };
  } finally {
    server.close();
  }
}

describe('create-xtarter-app --json', () => {
  test.each([
    ['--yes', ['app', '--yes', '--no-git']],
    [
      'every option set',
      ['app', '--template', 'next-chakra', '--pm', 'pnpm', '--no-clean'],
    ],
  ])(
    'with %s, prints only the result on stdout',
    async (_name, args) => {
      await withTempDir('cxa-json-', async (dir) => {
        const { code, stderr, stdout } = await runJson(dir, args);

        expect(JSON.parse(stdout)).toMatchObject({
          ciConfigsCleaned: false,
          dependenciesInstalled: true,
          success: true,
        });
        expect(stderr).toContain('install progress');
        expect(code).toBe(0);
      });
    },
    30_000
  );

  test.each([
    [[], 'project name, --template, --pm, --clean or --no-clean'],
    [['--yes'], 'project name'],
    [['app', '--pm', 'pnpm', '--clean'], '--template'],
  ])(
    'with %j, names what is missing instead of asking',
    async (args, missing) => {
      await withTempDir('cxa-json-', async (dir) => {
        const { code, stderr, stdout } = await runJson(dir, args);

        expect(stdout).toBe('');
        expect(JSON.parse(stderr)).toMatchObject({
          error: expect.stringContaining(`Missing: ${missing}.`),
          success: false,
        });
        expect(code).toBe(1);
        await expect(fs.access(path.join(dir, 'app'))).rejects.toThrow();
      });
    },
    30_000
  );
});
