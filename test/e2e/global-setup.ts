import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const CLIS = ['create-xtarter-app', 'xtarterize'];

/**
 * Pack both CLIs the way a release does and install the tarballs outside the
 * workspace, so a file missing from `files` or a dependency that only resolves
 * inside this repo fails the tests instead of reaching npm.
 */
export default function installPackedClis(): () => void {
  const dir = mkdtempSync(join(tmpdir(), 'xtarter-e2e-clis-'));
  const tarballs = CLIS.map((name) => {
    const tarball = join(dir, `${name}.tgz`);
    execFileSync('pnpm', ['pack', '--out', tarball], {
      cwd: resolve('apps', name),
      stdio: ['ignore', 'ignore', 'inherit'],
    });
    return tarball;
  });
  writeFileSync(join(dir, 'package.json'), '{"private":true}');
  execFileSync('npm', ['install', '--no-audit', '--no-fund', ...tarballs], {
    cwd: dir,
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  // Test workers start after this and inherit it.
  process.env.XTARTER_E2E_BIN = join(dir, 'node_modules', '.bin');
  return () => {
    rmSync(dir, { force: true, recursive: true });
  };
}
