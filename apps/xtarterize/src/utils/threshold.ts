/** Parse a relevance `--threshold`, or return the message to report. */
export function parseThreshold(
  value: string | undefined
): number | { error: string } {
  if (value === undefined) {
    return 0.1;
  }
  const threshold = Number.parseFloat(value);
  return threshold >= 0 && threshold <= 1
    ? threshold
    : {
        error: `Invalid --threshold "${value}": expected a number between 0 and 1`,
      };
}
