import { captureConsole } from '@test/helpers/console.js';
import { displayDiffs } from '@xtarterize/app/ui/diff-display.js';
import { describe, expect, test } from 'vite-plus/test';

describe('displayDiffs', () => {
  test('prints nothing when there are no diffs', async () => {
    const { logs } = await captureConsole(() => displayDiffs([]));

    expect(logs).toEqual([]);
  });
});
