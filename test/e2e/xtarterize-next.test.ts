import path from 'node:path';
import {
  commitAll,
  commitAsGitHubProject,
  journeyDir,
  shOk,
} from '@test/helpers/e2e.js';
import { describe, expect, test as it } from 'vite-plus/test';

// create-next-app pins a Biome older than the one Ultracite needs, which npm
// refuses to install beside it and pnpm accepts.
const apps = [
  { linter: 'biome', pm: 'npm' },
  { linter: 'biome', pm: 'pnpm' },
  { linter: 'eslint', pm: 'pnpm' },
];

describe.concurrent('xtarterize on a new Next.js app', () => {
  it.each(apps)(
    'with $linter and $pm, still builds and can be committed and pushed',
    async ({ linter, pm }) => {
      const { dir, remove } = await journeyDir();
      try {
        const app = path.join(dir, 'app');
        await shOk(
          dir,
          `npx --yes create-next-app@latest app --yes --ts --app --src-dir --${linter} --use-${pm} --disable-git`
        );
        await commitAsGitHubProject(app);
        // The Vite journey covers the skills.
        await shOk(app, 'xtarterize init --yes --skip agent/skills-install');
        // Turns the Git hooks on, as the next install would.
        await shOk(app, `${pm} run prepare`);

        await shOk(app, `${pm} run build`);
        await shOk(app, `${pm} run typecheck`);
        if (linter === 'biome') {
          await shOk(app, 'node_modules/.bin/ultracite fix src');
        }

        const bad = await commitAll(app, 'no type');
        expect(bad.code).not.toBe(0);
        expect(bad.stdout + bad.stderr).toContain('type-empty');
        const good = await commitAll(app, 'chore: conformance');
        expect(good.code, good.stderr).toBe(0);
        await shOk(app, 'git init --quiet --bare ../remote.git');
        await shOk(app, 'git push ../remote.git HEAD');
      } finally {
        await remove();
      }
    }
  );
});
