import { makeProfile, makeTask } from '@test/helpers/factories.js';
import { fixtureDir, fixtureProfile } from '@test/helpers/project.js';
import { run } from '@test/helpers/run.js';
import type { Task } from '@xtarterize/core';
import { resolveTasks, selectApplicableTasks } from '@xtarterize/core';
import { getAllTasks } from '@xtarterize/tasks';
import { describe, expect } from 'vite-plus/test';

describe('selectApplicableTasks', () => {
  test('filters tasks by applicability', async () => {
    const profile = await fixtureProfile('react-vite-tailwind');
    const allTasks = getAllTasks();
    const tasks = selectApplicableTasks(profile, allTasks);
    expect(tasks.length).toBeGreaterThan(0);
    expect(tasks.length).toBeLessThan(allTasks.length);

    // Vite tasks should be present for vite bundler
    const viteTasks = tasks.filter((t) => t.group === 'Vite Plugins');
    expect(viteTasks.length).toBeGreaterThan(0);
  });

  test('excludes vite tasks for non-vite projects', async () => {
    const profile = await fixtureProfile('nextjs');
    const allTasks = getAllTasks();
    const tasks = selectApplicableTasks(profile, allTasks);
    const viteTasks = tasks.filter((t) => t.group === 'Vite Plugins');
    expect(viteTasks).toHaveLength(0);
  });
});

describe('resolveTasks', () => {
  test('resolves every task in order', async () => {
    const profile = await fixtureProfile('react-vite-tailwind');
    const tasks = selectApplicableTasks(profile, getAllTasks());
    const resolved = await run(
      resolveTasks(tasks, fixtureDir('react-vite-tailwind'), profile)
    );

    expect(resolved.map((entry) => entry.task)).toEqual(tasks);
    for (const entry of resolved) {
      expect(entry.error).toBeUndefined();
      expect(['new', 'patch', 'skip', 'conflict']).toContain(entry.status);
    }
  });
});

const rootTask = makeTask({
  status: 'skip',
  group: 'test',
  id: 'test/root',
  label: 'test/root',
  scope: 'root',
});
const packageTask = makeTask({
  status: 'skip',
  group: 'test',
  id: 'test/package',
  label: 'test/package',
  scope: 'package',
});
const bothTask = makeTask({
  status: 'skip',
  group: 'test',
  id: 'test/both',
  label: 'test/both',
  scope: 'both',
});
describe('selectApplicableTasks - scope filtering', () => {
  test('includes all tasks regardless of scope in non-monorepo', () => {
    const profile = makeProfile({ monorepo: false });
    const tasks = selectApplicableTasks(profile, [
      rootTask,
      packageTask,
      bothTask,
    ]);
    expect(tasks).toHaveLength(3);
    expect(tasks.map((t) => t.id)).toEqual([
      'test/root',
      'test/package',
      'test/both',
    ]);
  });

  test('excludes package-scoped tasks at monorepo root', () => {
    const profile = makeProfile({ monorepo: true, workspaceRoot: true });
    const tasks = selectApplicableTasks(profile, [
      rootTask,
      packageTask,
      bothTask,
    ]);
    expect(tasks).toHaveLength(2);
    expect(tasks.map((t) => t.id)).toEqual(['test/root', 'test/both']);
  });
});

describe('selectApplicableTasks - scope filtering', () => {
  test('excludes root-scoped tasks inside workspace package', () => {
    const profile = makeProfile({ monorepo: true, workspaceRoot: false });
    const tasks = selectApplicableTasks(profile, [
      rootTask,
      packageTask,
      bothTask,
    ]);
    expect(tasks).toHaveLength(2);
    expect(tasks.map((t) => t.id)).toEqual(['test/package', 'test/both']);
  });

  test('applies applicable() filter before scope filter', () => {
    const nonApplicableTask: Task = {
      ...packageTask,
      applicable: () => false,
    };
    const profile = makeProfile({ monorepo: true, workspaceRoot: false });
    const tasks = selectApplicableTasks(profile, [rootTask, nonApplicableTask]);
    // nonApplicableTask excluded by applicable(), rootTask excluded by scope
    expect(tasks).toHaveLength(0);
  });
});
