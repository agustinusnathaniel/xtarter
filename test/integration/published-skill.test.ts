// The xtarterize agent skill in skills/ ships to users, so its task and command references must
// match what the CLI actually offers. This replaces the CONTRIBUTING.md reminder to update the
// skill by hand when commands or the task catalog change.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { getAllTasks } from '@xtarterize/tasks';
import { describe, expect } from 'vite-plus/test';

const TASK_REFERENCE = 'skills/xtarterize/references/tasks.md';
const COMMAND_REFERENCE = 'skills/xtarterize/references/commands.md';
const TASK_ID = /`(?<id>[a-z0-9-]+\/[a-z0-9-]+)`/gu;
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

describe('published xtarterize skill', () => {
  test('task reference lists exactly the registered tasks', () => {
    const reference = readFileSync(TASK_REFERENCE, 'utf8');
    const documented = new Set(
      [...reference.matchAll(TASK_ID)].map((m) => m.groups?.id)
    );
    const registered = new Set(getAllTasks().map((task) => task.id));

    expect([...registered].filter((id) => !documented.has(id))).toEqual([]);
    expect([...documented].filter((id) => !registered.has(id ?? ''))).toEqual(
      []
    );
    expect(Number(reference.match(TASK_COUNT)?.groups?.count)).toBe(
      registered.size
    );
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
