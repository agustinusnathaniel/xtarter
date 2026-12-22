import { resolveRuntimeContext } from '@xtarterize/app/utils/runtime.js';
import { afterEach, describe, expect, test, vi } from 'vite-plus/test';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('resolveRuntimeContext', () => {
  test.each([
    ['true', true],
    ['1', true],
    ['false', false],
    ['0', false],
    ['', false],
    [undefined, false],
  ])('with CI=%s, quiet is %s', (value, quiet) => {
    vi.stubEnv('CI', value);

    expect(resolveRuntimeContext({}).quiet).toBe(quiet);
  });
});
