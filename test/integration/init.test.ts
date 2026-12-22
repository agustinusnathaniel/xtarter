import { fixtureDir, fixtureProfile } from '@test/helpers/project.js';
import { run } from '@test/helpers/run.js';
import { resolveTasks, selectApplicableTasks } from '@xtarterize/core';
import { getAllTasks } from '@xtarterize/tasks';
import { describe, expect } from 'vite-plus/test';

const allTasks = getAllTasks();

describe('init integration', () => {
  test('runs full init on react-vite-tailwind (biome baseline)', async () => {
    const testDir = fixtureDir('react-vite-tailwind');
    const profile = await fixtureProfile('react-vite-tailwind');
    expect(profile.framework).toBe('react');
    expect(profile.bundler).toBe('vite');

    const tasks = selectApplicableTasks(profile, allTasks);
    expect(tasks.length).toBeGreaterThan(0);
    expect(tasks.some((t) => t.id === 'lint/biome')).toBe(true);
    expect(tasks.some((t) => t.id === 'lint/oxlint')).toBe(false);
    expect(tasks.some((t) => t.id === 'lint/oxfmt')).toBe(false);

    const resolved = await run(resolveTasks(tasks, testDir, profile));
    expect(
      resolved.some(({ status }) => status === 'new' || status === 'patch')
    ).toBe(true);
  });

  test('applies oxlint/oxfmt tasks on vite-plus-no-lint, not biome', async () => {
    const profile = await fixtureProfile('vite-plus-no-lint');
    expect(profile.vitePlus).toBe(true);
    expect(profile.existing.biome).toBe(false);

    const tasks = selectApplicableTasks(profile, allTasks);
    expect(tasks.some((t) => t.id === 'lint/biome')).toBe(false);
    expect(tasks.some((t) => t.id === 'lint/oxlint')).toBe(true);
    expect(tasks.some((t) => t.id === 'lint/oxfmt')).toBe(true);
  });
});

describe('init integration', () => {
  test('skips oxlint/oxfmt on vite-plus-biome, applies biome', async () => {
    const profile = await fixtureProfile('vite-plus-biome');
    expect(profile.vitePlus).toBe(true);
    expect(profile.existing.biome).toBe(true);

    const tasks = selectApplicableTasks(profile, allTasks);
    expect(tasks.some((t) => t.id === 'lint/biome')).toBe(true);
    expect(tasks.some((t) => t.id === 'lint/oxlint')).toBe(false);
    expect(tasks.some((t) => t.id === 'lint/oxfmt')).toBe(false);
  });

  test('skips all lint tasks on eslint-project', async () => {
    const profile = await fixtureProfile('eslint-project');
    expect(profile.existing.eslint).toBe(true);

    const tasks = selectApplicableTasks(profile, allTasks);
    expect(tasks.some((t) => t.id === 'lint/biome')).toBe(false);
    expect(tasks.some((t) => t.id === 'lint/oxlint')).toBe(false);
    expect(tasks.some((t) => t.id === 'lint/oxfmt')).toBe(false);
  });

  test('skips biome on standalone oxlint, applies the oxlint and oxfmt tasks', async () => {
    const profile = await fixtureProfile('oxlint-standalone');
    expect(profile.existing.oxlint).toBe(true);
    expect(profile.existing.oxfmt).toBe(false);
    expect(profile.vitePlus).toBe(false);

    const tasks = selectApplicableTasks(profile, allTasks);
    expect(tasks.some((t) => t.id === 'lint/biome')).toBe(false);
    // oxlint task applies because existing.oxlint is true
    expect(tasks.some((t) => t.id === 'lint/oxlint')).toBe(true);
    // `ultracite fix` in the pre-commit hook needs Oxfmt beside Oxlint
    expect(tasks.some((t) => t.id === 'lint/oxfmt')).toBe(true);
  });
});
