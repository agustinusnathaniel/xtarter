import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vite-plus/test';

const distPath = fileURLToPath(
  new URL('../../apps/docs/dist', import.meta.url)
);
const llmsTxtPath = path.join(distPath, 'llms.txt');
const sitemapIndexPath = path.join(distPath, 'sitemap-index.xml');
const runDocsArtifactTests = process.env.XTARTERIZE_TEST_DOCS_ARTIFACTS === '1';
const skipDocsArtifactTests = !(
  runDocsArtifactTests && fs.existsSync(distPath)
);

const configBookmarks = [
  'shared-rules',
  'biome',
  'oxlint',
  'oxfmt',
  'vite',
  'layers',
  'opt-in-oxlint-layers',
  'versioning',
];

// Build artifacts are tested explicitly after a completed docs build. Keeping
// this suite opt-in avoids racing a concurrent Turbo docs build.
const docsArtifactSuite = describe.skipIf(skipDocsArtifactTests);
docsArtifactSuite('docs build artifacts', () => {
  it('keeps config bookmarks linked to their matching guide sections', () => {
    const landing = fs.readFileSync(
      path.join(distPath, 'config/index.html'),
      'utf8'
    );
    const guide = fs.readFileSync(
      path.join(distPath, 'config/guide/index.html'),
      'utf8'
    );

    expect(landing).toContain('id="quick-start"');
    for (const section of configBookmarks) {
      expect(landing).toContain(`id="${section}"`);
      expect(landing).toContain(`href="/config/guide/#${section}"`);
      expect(guide).toContain(`id="${section}"`);
    }
  });

  it('includes the configured llms.txt details and optional links', () => {
    const llmsTxt = fs.readFileSync(llmsTxtPath, 'utf8');
    expect(llmsTxt).toContain('xtarter agent instructions');
    expect(llmsTxt).toContain('https://xtarter.sznm.dev/sitemap-index.xml');
    expect(llmsTxt).toContain('https://xtarter.sznm.dev/about/');
    expect(llmsTxt).toContain('https://xtarter.sznm.dev/agents.md');
    expect(llmsTxt).toContain('create-xtarter-app');
  });

  it('generates the sitemap index', () => {
    expect(fs.existsSync(sitemapIndexPath)).toBe(true);
  });

  it('writes markdown mirrors for built pages', () => {
    const xtarterizeMirror = path.join(distPath, 'xtarterize.md');
    expect(fs.existsSync(xtarterizeMirror)).toBe(true);
    expect(fs.statSync(xtarterizeMirror).size).toBeGreaterThan(0);
    expect(fs.readFileSync(xtarterizeMirror, 'utf8')).not.toContain(
      'SearchCtrlK'
    );

    expect(fs.existsSync(path.join(distPath, 'index.md'))).toBe(true);
    const agentsPath = path.join(distPath, 'agents.md');
    expect(fs.existsSync(agentsPath)).toBe(true);
    expect(fs.readFileSync(agentsPath, 'utf8')).toContain(
      'When to use xtarter'
    );
  });

  it('ships the worker with content negotiation and Vary', () => {
    const workerPath = path.join(distPath, '_worker.js');
    expect(fs.existsSync(workerPath)).toBe(true);
    const content = fs.readFileSync(workerPath, 'utf8');
    expect(content).toContain('text/markdown');
    expect(content).toMatch(/Vary|Accept/u);
  });

  it('writes a markdown 404 page', () => {
    expect(fs.existsSync(path.join(distPath, '404.md'))).toBe(true);
  });

  it('llms.txt documents when to use', () => {
    const llmsTxt = fs.readFileSync(llmsTxtPath, 'utf8');
    expect(llmsTxt).toContain('When to use');
  });
});
