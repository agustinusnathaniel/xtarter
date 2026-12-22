import { makeResolved } from '@test/helpers/factories.js';
import { formatCheckAnnotations } from '@xtarterize/app/ui/annotations.js';
import type { DiagnosticCheck, TaskStatus } from '@xtarterize/core';
import { describe, expect } from 'vite-plus/test';

const strictTask = (
  status: TaskStatus,
  configTargets?: Array<string>,
  label = 'Strict TypeScript'
) => makeResolved({ configTargets, id: 'ts/strict', label, status });

describe('formatCheckAnnotations', () => {
  test('emits error annotation per non-conformant task with file target', () => {
    const tasks = [strictTask('patch', ['tsconfig.json'])];

    const output = formatCheckAnnotations(tasks, []);

    expect(output).toContain(
      '::error file=tsconfig.json,title=Strict TypeScript::ts/strict is patch'
    );
  });

  test('omits conformant tasks', () => {
    const tasks = [strictTask('skip', ['tsconfig.json'])];

    const output = formatCheckAnnotations(tasks, []);

    expect(output).not.toContain('ts/strict');
    expect(formatCheckAnnotations([], [])).toBe('');
  });

  test('uses configTargets[0] as file', () => {
    const tasks = [strictTask('new', ['tsconfig.json', 'package.json'])];

    const output = formatCheckAnnotations(tasks, []);

    expect(output).toContain('file=tsconfig.json');
    expect(output).not.toContain('package.json');
  });
});

describe('formatCheckAnnotations', () => {
  test('omits file when no configTargets', () => {
    const tasks = [strictTask('patch')];

    const output = formatCheckAnnotations(tasks, []);

    expect(output).toMatch(/^::error title=Strict TypeScript::/u);
  });

  test('maps fail diagnostic to error and warn to warning', () => {
    const diagnostics: Array<DiagnosticCheck> = [
      { message: 'Biome + ESLint', name: 'Conflict', status: 'fail' },
      { message: 'missing', name: 'Tools', status: 'warn' },
      { message: 'ok', name: 'Passing', status: 'pass' },
    ];

    const output = formatCheckAnnotations([], diagnostics);

    expect(output).toContain('::error title=Conflict::Biome + ESLint');
    expect(output).toContain('::warning title=Tools::missing');
    expect(output).not.toContain('Passing');
  });
});

describe('formatCheckAnnotations', () => {
  test('escapes property and data values', () => {
    const tasks = [strictTask('patch', ['tsconfig.json'], 'A:B, C%')];
    const diagnostics: Array<DiagnosticCheck> = [
      { message: '100% done\nnext', name: 'Tool', status: 'fail' },
    ];

    const output = formatCheckAnnotations(tasks, diagnostics);

    expect(output).toContain('title=A%3AB%2C C%25');
    expect(output).toContain('100%25 done%0Anext');
    expect(output).not.toContain('A:B, C%');
    expect(output).not.toContain('100% done\n');
  });

  test('annotations join with newline', () => {
    const tasks = [
      strictTask('patch', ['tsconfig.json']),
      makeResolved({ configTargets: ['biome.json'], id: 'lint/biome' }),
    ];

    const output = formatCheckAnnotations(tasks, []);

    const lines = output.split('\n');
    expect(lines).toHaveLength(2);
    expect(output).not.toMatch(/\n$/u);
  });
});
