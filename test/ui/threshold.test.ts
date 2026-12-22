import { parseThreshold } from '@xtarterize/app/utils/threshold.js';
import { describe, expect } from 'vite-plus/test';

describe('parseThreshold', () => {
  test.each([
    [undefined, 0.1],
    ['0', 0],
    ['0.5', 0.5],
    ['1', 1],
  ])('reads %s as %s', (value, expected) => {
    expect(parseThreshold(value)).toBe(expected);
  });

  test.each(['abc', '', '-0.5', '2'])('rejects "%s"', (value) => {
    expect(parseThreshold(value)).toEqual({
      error: `Invalid --threshold "${value}": expected a number between 0 and 1`,
    });
  });
});
