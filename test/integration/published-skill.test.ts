// The xtarterize agent skill in skills/ ships to users, so its task and command references must
// match what the CLI actually offers. The docs task overview tables are checked the same way.
// This replaces the CONTRIBUTING.md reminder to update them by hand when commands or the task
// catalog change.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { getAllTasks } from '@xtarterize/tasks';
import { describe, expect } from 'vite-plus/test';

const TASK_REFERENCE = 'skills/xtarterize/references/tasks.md';
const COMMAND_REFERENCE = 'skills/xtarterize/references/commands.md';
const DOCS_TASK_OVERVIEW =
  'apps/docs/src/content/docs/xtarterize/guide/tasks/overview.mdx';
// Task IDs in hand-written tables only. Prose can mention other `owner/repo`
// IDs, such as skill repositories, that are not tasks.
const TABLE_TASK_ID = /^\|[^`\n]*`(?<id>[a-z0-9-]+\/[a-z0-9-]+)`/gmu;
const TASK_COUNT = /All (?<count>\d+) built-in tasks/u;
const USAGE_LINE = /USAGE\s+xtarterize (?<commands>[a-z|]+)/u;
// SGR color codes the CLI prints around its help text.
const ANSI_ESCAPE = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, 'gu');

function cliCommands(): Array<string> {
  const help = execFileSync(
    'node',
    ['apps/xtarterize/dist/index.mjs', '--help'],
    {
      encoding: 'utf8',
    }
  ).replace(ANSI_ESCAPE, '');
  return help.match(USAGE_LINE)?.groups?.commands.split('|') ?? [];
}

function expectTaskCatalog(text: string): void {
  const documented = new Set(
    [...text.matchAll(TABLE_TASK_ID)].map((m) => m.groups?.id)
  );
  const registered = new Set(getAllTasks().map((task) => task.id));

  expect([...registered].filter((id) => !documented.has(id))).toEqual([]);
  expect([...documented].filter((id) => !registered.has(id ?? ''))).toEqual([]);
}

describe('published xtarterize skill', () => {
  test('task reference lists exactly the registered tasks', () => {
    const reference = readFileSync(TASK_REFERENCE, 'utf8');

    expectTaskCatalog(reference);
    expect(Number(reference.match(TASK_COUNT)?.groups?.count)).toBe(
      getAllTasks().length
    );
  });

  test('docs task overview lists exactly the registered tasks', () => {
    expectTaskCatalog(readFileSync(DOCS_TASK_OVERVIEW, 'utf8'));
  });

  test('command reference covers every CLI command', () => {
    const reference = readFileSync(COMMAND_REFERENCE, 'utf8');
    const commands = cliCommands();

    expect(commands.length).toBeGreaterThan(0);
    expect(
      commands.filter((command) => !reference.includes(`xtarterize ${command}`))
    ).toEqual([]);
  });
});
