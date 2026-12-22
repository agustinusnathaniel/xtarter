import type { parseModule } from 'magicast';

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

/** Whether code names a module, by `import`, `import()`, or `require()`. */
export function referencesModule(code: string, specifier: string): boolean {
  return code.includes(`"${specifier}"`) || code.includes(`'${specifier}'`);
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
