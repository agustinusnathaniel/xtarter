import { access } from 'node:fs/promises';
import path from 'node:path';
import { SKILL_CATALOG } from '@tasks/agent/catalog.js';
import { journeyDir, shOk } from '@test/helpers/e2e.js';
import { expect, test as it } from 'vite-plus/test';

const skillsBySource = Map.groupBy(SKILL_CATALOG, ({ source }) => source);

// These repositories belong to other people, who move and retire skills.
it.concurrent.each([...skillsBySource])(
  '%s still has the skills the catalog names',
  async (source, entries) => {
    const { dir, remove } = await journeyDir();
    try {
      const names = [...new Set(entries.map(({ skill }) => skill))];
      const flags = names.map((name) => `--skill ${name}`).join(' ');
      await shOk(dir, `npx --yes skills@latest add ${source} ${flags} -y`);
      for (const name of names) {
        await expect(
          access(path.join(dir, '.agents', 'skills', name)),
          name
        ).resolves.toBeUndefined();
      }
    } finally {
      await remove();
    }
  }
);
