import { generateCode, parseModule } from 'magicast';

const LEADING_WHITESPACE = /^[\t ]*/u;
const LEADING_TABS = /^\t+/u;
const LEADING_SPACES = /^ +/u;
const DEFAULT_INDENT_WIDTH = 2;

export interface IndentStyle {
  useTabs: boolean;
  width: number;
}

/**
 * Detect the file's indentation. magicast's own detection reports tab files
 * as width 1 and 4-space files as width 2, which recast then re-prints wrong.
 */
export function detectIndent(code: string): IndentStyle {
  let tabLines = 0;
  let spaceLines = 0;
  let previousWidth = 0;
  const deltas = new Map<number, number>();

  for (const line of code.split('\n')) {
    if (line.trim() === '') {
      continue;
    }
    const indent = LEADING_WHITESPACE.exec(line)?.[0] ?? '';
    if (indent.startsWith('\t')) {
      tabLines++;
      continue;
    }
    if (indent.length > 0) {
      spaceLines++;
    }
    // A delta of 1 is almost always a JSDoc ` *` continuation, not indentation.
    const delta = indent.length - previousWidth;
    if (delta > 1) {
      deltas.set(delta, (deltas.get(delta) ?? 0) + 1);
    }
    previousWidth = indent.length;
  }

  if (tabLines > spaceLines) {
    return { useTabs: true, width: DEFAULT_INDENT_WIDTH };
  }
  let width = DEFAULT_INDENT_WIDTH;
  let widthCount = 0;
  for (const [delta, count] of deltas) {
    if (count > widthCount) {
      width = delta;
      widthCount = count;
    }
  }
  return { useTabs: false, width };
}

function expandLeadingTabs(line: string, width: number): string {
  return line.replace(LEADING_TABS, (tabs) => ' '.repeat(tabs.length * width));
}

/**
 * Convert recast's space-indented output back to tabs. Lines recast reused
 * verbatim are restored byte-for-byte from the original, so only newly
 * printed lines are re-indented.
 */
function restoreTabs(original: string, generated: string, width: number) {
  const originals = new Map<string, string | null>();
  for (const line of original.split('\n')) {
    const expanded = expandLeadingTabs(line, width);
    const known = originals.get(expanded);
    originals.set(
      expanded,
      known === undefined || known === line ? line : null
    );
  }

  return generated
    .split('\n')
    .map((line) => {
      const known = originals.get(line);
      if (known) {
        return known;
      }
      return line.replace(LEADING_SPACES, (spaces) => {
        const tabs = Math.floor(spaces.length / width);
        return '\t'.repeat(tabs) + ' '.repeat(spaces.length % width);
      });
    })
    .join('\n');
}

/**
 * recast mis-indents re-printed nodes in tab-indented files, so parse a
 * space-indented copy and let generateCodeWithIndent convert it back.
 */
export function parseModuleWithIndent(code: string, indent: IndentStyle) {
  const source = indent.useTabs
    ? code
        .split('\n')
        .map((line) => expandLeadingTabs(line, indent.width))
        .join('\n')
    : code;
  return parseModule(source, { tabWidth: indent.width });
}

export function generateCodeWithIndent(
  original: string,
  mod: ReturnType<typeof parseModule>,
  indent: IndentStyle
): string {
  const { code } = generateCode(mod, {
    format: { tabWidth: indent.width, useTabs: false },
  });
  const reindented = indent.useTabs
    ? restoreTabs(original, code, indent.width)
    : code;
  // recast drops the final newline; keep the file's own.
  return original.endsWith('\n') && !reindented.endsWith('\n')
    ? `${reindented}\n`
    : reindented;
}
