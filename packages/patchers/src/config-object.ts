import type { parseModule } from 'magicast';

/** Printer and parser metadata on AST nodes; some of it is cyclic. */
const NON_CHILD_KEYS = new Set(['comments', 'loc', 'original', 'tokens']);

export function resolveConfigObject(
  defaultExport: unknown
): Record<string, unknown> | null {
  if (typeof defaultExport !== 'object' || defaultExport === null) {
    return null;
  }
  const wrapped = defaultExport as {
    $args?: Array<unknown>;
    $type?: string;
  };
  const config =
    wrapped.$type === 'function-call' ? wrapped.$args?.[0] : defaultExport;
  return typeof config === 'object' && config !== null
    ? (config as Record<string, unknown>)
    : null;
}

/** Follow a dotted key path such as `lint.extends` through nested objects. */
export function resolvePath(
  config: Record<string, unknown> | null,
  path: string
): unknown {
  let current: unknown = config;
  for (const segment of path.split('.')) {
    if (typeof current !== 'object' || current === null) {
      return;
    }
    current = (current as Record<string, unknown>)[segment];
  }
  return current;
}

type AstNode = Record<string, unknown>;

/** The specifier node of an expression or statement that loads a module. */
function moduleSource(node: AstNode): unknown {
  switch (node.type) {
    case 'ImportDeclaration':
    case 'ImportExpression':
      return node.source;
    case 'TSExternalModuleReference':
      return node.expression;
    case 'CallExpression': {
      const callee = node.callee as { name?: string; type: string };
      return callee.type === 'Import' || callee.name === 'require'
        ? (node.arguments as Array<unknown>)[0]
        : undefined;
    }
    default:
      return;
  }
}

/** Text of a string literal, or of a template literal up to its first hole. */
function literalText(node: unknown): string | undefined {
  const literal = node as
    | { quasis?: Array<{ value: { cooked: string } }>; value?: unknown }
    | undefined;
  const text = literal?.quasis?.[0]?.value.cooked ?? literal?.value;
  return typeof text === 'string' ? text : undefined;
}

/**
 * Whether the module loads a package or one of its subpaths, by `import`,
 * `import()`, or `require()`. Comments and plain strings do not count.
 */
export function loadsPackage(
  mod: ReturnType<typeof parseModule>,
  name: string
): boolean {
  const visit = (value: unknown): boolean => {
    if (typeof value !== 'object' || value === null) {
      return false;
    }
    if (Array.isArray(value)) {
      return value.some(visit);
    }
    const specifier = literalText(moduleSource(value as AstNode));
    return (
      specifier === name ||
      specifier?.startsWith(`${name}/`) === true ||
      Object.entries(value).some(
        ([key, child]) => !NON_CHILD_KEYS.has(key) && visit(child)
      )
    );
  };
  return visit(mod.$ast);
}

export interface ImportItem {
  from: string;
  local: string;
}

export function importItems(
  mod: ReturnType<typeof parseModule>
): Array<ImportItem> {
  return (mod.imports as unknown as { $items: Array<ImportItem> }).$items;
}
