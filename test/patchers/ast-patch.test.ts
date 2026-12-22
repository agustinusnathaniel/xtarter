import { injectVitePluginIntoCode } from '@xtarterize/patchers';
import { describe, expect } from 'vite-plus/test';

const options = {
  configPath: '/project/vite.config.ts',
  importName: 'checker',
  importPath: 'vite-plugin-checker',
  pluginExpression: 'checker({ typescript: true })',
};

describe('injectVitePluginIntoCode', () => {
  test('injects plugin into array-style config', () => {
    const code = `import { defineConfig } from 'vite'\n\nexport default defineConfig({\n  plugins: [],\n})\n`;

    const result = injectVitePluginIntoCode(code, options);

    expect(result.success).toBe(true);
    expect(result.generatedCode).toContain('vite-plugin-checker');
    expect(result.generatedCode).toContain('checker');
  });

  test('preserves tab indentation and indents inserted plugins with tabs', () => {
    const code =
      "import { defineConfig } from 'vite'\n\nexport default defineConfig({\n\tplugins: [react()],\n\tresolve: {\n\t\talias: {\n\t\t\t'@': '/src',\n\t\t},\n\t},\n})\n";

    const result = injectVitePluginIntoCode(code, options);

    expect(result.generatedCode).toBe(
      "import checker from 'vite-plugin-checker';\nimport { defineConfig } from 'vite'\n\nexport default defineConfig({\n\tplugins: [\n\t\treact(),\n\t\tchecker({ typescript: true }),\n\t],\n\tresolve: {\n\t\talias: {\n\t\t\t'@': '/src',\n\t\t},\n\t},\n})\n"
    );
    expect(
      injectVitePluginIntoCode(result.generatedCode ?? '', options)
        .generatedCode
    ).toBe(result.generatedCode);
  });

  test('preserves 4-space indentation width for inserted plugins', () => {
    const code = `import { defineConfig } from 'vite'\n\nexport default defineConfig({\n    plugins: [\n        react(),\n    ],\n})\n`;

    const result = injectVitePluginIntoCode(code, options);

    expect(result.generatedCode).toContain(
      '\n        react(),\n        checker({ typescript: true }),\n    ],\n'
    );
  });
});

describe('injectVitePluginIntoCode plugin detection', () => {
  test('skips if plugin already present', () => {
    const code = `import { defineConfig } from 'vite'\nimport checker from 'vite-plugin-checker'\n\nexport default defineConfig({\n  plugins: [checker()],\n})\n`;

    const result = injectVitePluginIntoCode(code, options);

    expect(result.success).toBe(true);
    expect(result.generatedCode).toBe(code);
  });

  test('injects plugin when checker is only mentioned in a comment', () => {
    const code = `// checker runs type checking in CI\nimport { defineConfig } from 'vite'\n\nexport default defineConfig({\n  plugins: [],\n})\n`;

    const result = injectVitePluginIntoCode(code, options);

    expect(result.success).toBe(true);
    expect(result.generatedCode).toContain("from 'vite-plugin-checker'");
    expect(result.generatedCode).toContain('checker({ typescript: true })');
    expect(result.generatedCode).not.toBe(code);
  });

  test('injects plugin when an identifier contains the checker name', () => {
    const code = `import { defineConfig } from 'vite'\n\nconst typechecker = () => null\n\nexport default defineConfig({\n  plugins: [typechecker()],\n})\n`;

    const result = injectVitePluginIntoCode(code, options);

    expect(result.success).toBe(true);
    expect(result.generatedCode).toContain("from 'vite-plugin-checker'");
    expect(result.generatedCode).toContain('checker({ typescript: true })');
  });

  test.each([
    [
      'a dynamic import',
      "import('vite-plugin-checker').then((m) => m.default())",
    ],
    ['require', "require('vite-plugin-checker').default()"],
    ['a template literal', 'require(`vite-plugin-checker`).default()'],
  ])('skips if the package is loaded with %s', (_label, call) => {
    const code = `import { defineConfig } from 'vite'\n\nexport default defineConfig({\n  plugins: [${call}],\n})\n`;

    expect(injectVitePluginIntoCode(code, options).generatedCode).toBe(code);
  });

  test.each([
    "import checker from 'vite-plugin-checker/sub'",
    "import checker = require('vite-plugin-checker')",
  ])('skips next to %s', (line) => {
    const code = `${line}\n\nexport default { plugins: [checker()] }\n`;

    expect(injectVitePluginIntoCode(code, options).generatedCode).toBe(code);
  });

  test.each([
    ['a commented-out import', "// import checker from 'vite-plugin-checker'"],
    ['a plain string', "const name = 'vite-plugin-checker'"],
    ['a sibling package', "import x from 'vite-plugin-checker-extra'"],
  ])('injects plugin next to %s', (_label, line) => {
    const code = `${line}\nexport default { plugins: [] }\n`;

    expect(injectVitePluginIntoCode(code, options).generatedCode).toContain(
      'checker({ typescript: true })'
    );
  });
});

describe('injectVitePluginIntoCode', () => {
  test('skips if the package is imported under a different local name', () => {
    const code = `import { defineConfig } from 'vite'\nimport myChecker from 'vite-plugin-checker'\n\nexport default defineConfig({\n  plugins: [myChecker()],\n})\n`;

    const result = injectVitePluginIntoCode(code, options);

    expect(result.success).toBe(true);
    expect(result.generatedCode).toBe(code);
  });

  test('handles function-style config gracefully', () => {
    const code = `import { defineConfig } from 'vite'\n\nexport default defineConfig(() => ({\n  plugins: [],\n})\n`;

    const result = injectVitePluginIntoCode(code, options);

    expect(result.success).toBe(false);
    expect(result.fallback).toBeDefined();
  });
});
