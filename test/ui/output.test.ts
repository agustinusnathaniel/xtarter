import { captureConsole } from '@test/helpers/console.js';
import {
  reportCancelled,
  reportFailure,
  reportResult,
} from '@xtarterize/app/ui/output.js';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  test,
  vi,
} from 'vite-plus/test';

beforeEach(() => {
  process.exitCode = 0;
});

afterEach(() => {
  process.exitCode = 0;
});

describe('command output under --json', () => {
  test('a result prints one line of JSON and no terminal text', async () => {
    const terminal = vi.fn();
    const payload = { errors: [], note: 'two\nlines', ok: true };
    const { logs } = await captureConsole(() =>
      reportResult('json', payload, terminal)
    );

    expect(logs).toHaveLength(1);
    expect(logs[0]).not.toContain('\n');
    expect(JSON.parse(logs[0])).toEqual(payload);
    expect(terminal).not.toHaveBeenCalled();
    expect(process.exitCode).toBe(0);
  });

  test('a failure lists its error and fails the process', async () => {
    const { logs } = await captureConsole(() =>
      reportFailure('json', { error: 'boom', filepath: 'a.json' }, vi.fn())
    );

    expect(logs.map((line) => JSON.parse(line))).toEqual([
      { error: 'boom', errors: ['boom'], filepath: 'a.json', ok: false },
    ]);
    expect(process.exitCode).toBe(1);
  });

  test('a cancelled run is not ok but does not fail the process', async () => {
    const { logs } = await captureConsole(() => reportCancelled('json'));

    expect(logs.map((line) => JSON.parse(line))).toEqual([
      { cancelled: true, errors: [], message: 'Cancelled', ok: false },
    ]);
    expect(process.exitCode).toBe(0);
  });
});

describe('command output in the terminal', () => {
  test('a failure prints only its terminal text and fails the process', async () => {
    const terminal = vi.fn();
    const { logs } = await captureConsole(() =>
      reportFailure('terminal', { error: 'boom' }, terminal)
    );

    expect(logs).toEqual([]);
    expect(terminal).toHaveBeenCalledTimes(1);
    expect(process.exitCode).toBe(1);
  });
});
