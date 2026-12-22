import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { inTerminal, journeyDir } from '@test/helpers/e2e.js';
import { expect, test as it } from 'vite-plus/test';

// Uses util-linux `script` to give the CLI a real terminal.
it.runIf(process.platform === 'linux')(
  'init asks in a terminal, then applies what was chosen',
  async () => {
    const { dir, remove } = await journeyDir();
    try {
      await mkdir(path.join(dir, '.git'));
      await writeFile(
        path.join(dir, 'package.json'),
        JSON.stringify({ devDependencies: { typescript: '^7.0.0' }, name: 'p' })
      );
      await writeFile(path.join(dir, 'tsconfig.json'), '{}');

      const { code, output } = await inTerminal(
        dir,
        'xtarterize init --only ts/paths',
        { answer: '\r', prompt: 'How would you like to proceed?' }
      );

      expect(code, output).toBe(0);
      expect(
        JSON.parse(await readFile(path.join(dir, 'tsconfig.json'), 'utf8'))
      ).toEqual({ compilerOptions: { paths: { '@/*': ['./src/*'] } } });
    } finally {
      await remove();
    }
  }
);
