// Checks repository rules that used to live only as prose in AGENTS.md, CONTRIBUTING.md, and
// docs/ADRs/README.md. Each check prints PASS or FAIL lines; any FAIL exits 1.
//
// The changelog check compares against TEST_CHANGED_SINCE (set in CI for pull requests) or the
// merge base with origin/main. With neither available it says so and skips that one check.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const failures: Array<string> = [];

function fail(rule: string, detail: string): void {
  failures.push(`FAIL [${rule}] ${detail}`);
}

function listFiles(dir: string): Array<string> {
  if (!existsSync(dir)) {
    return [];
  }
  return readdirSync(dir, { encoding: 'utf8', recursive: true })
    .map((entry) => join(dir, entry))
    .filter(
      (path) => !path.includes('node_modules') && statSync(path).isFile()
    );
}

interface Manifest {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  name: string;
  peerDependencies?: Record<string, string>;
}

function readManifests(): Map<string, Manifest> {
  const manifests = new Map<string, Manifest>();
  for (const root of ['apps', 'packages']) {
    for (const name of readdirSync(root)) {
      const path = join(root, name, 'package.json');
      if (existsSync(path)) {
        manifests.set(path, JSON.parse(readFileSync(path, 'utf8')) as Manifest);
      }
    }
  }
  return manifests;
}

// Which workspace packages each package may depend on at runtime (ADR 002).
const ALLOWED_RUNTIME_WORKSPACE_DEPS: Record<string, Array<string>> = {
  '@xtarter/config': [],
  '@xtarter/create': [],
  '@xtarter/docs': [],
  '@xtarterize/core': [],
  '@xtarterize/patchers': [],
  '@xtarterize/tasks': [
    '@xtarter/config',
    '@xtarterize/core',
    '@xtarterize/patchers',
  ],
  'create-xtarter-app': [],
  xtarterize: [],
};

function checkWorkspaceBoundaries(manifests: Map<string, Manifest>): void {
  const workspaceNames = new Set([...manifests.values()].map((m) => m.name));
  for (const [path, manifest] of manifests) {
    const allowed = ALLOWED_RUNTIME_WORKSPACE_DEPS[manifest.name];
    if (!allowed) {
      fail(
        'boundaries',
        `${path}: add ${manifest.name} to ALLOWED_RUNTIME_WORKSPACE_DEPS`
      );
      continue;
    }
    const runtime = Object.keys({
      ...manifest.dependencies,
      ...manifest.peerDependencies,
    });
    for (const dep of runtime) {
      if (workspaceNames.has(dep) && !allowed.includes(dep)) {
        fail(
          'boundaries',
          `${path}: ${manifest.name} must not depend on ${dep} at runtime`
        );
      }
    }
    if (manifest.name === '@xtarter/docs') {
      const all = Object.keys({
        ...manifest.dependencies,
        ...manifest.devDependencies,
      });
      for (const dep of all.filter((d) => workspaceNames.has(d))) {
        fail(
          'boundaries',
          `${path}: docs imports published packages only, not ${dep}`
        );
      }
    }
  }
}

function checkCatalog(manifests: Map<string, Manifest>): void {
  const users = new Map<string, Array<{ path: string; range: string }>>();
  for (const [path, manifest] of manifests) {
    const deps = { ...manifest.dependencies, ...manifest.devDependencies };
    for (const [dep, range] of Object.entries(deps)) {
      if (range.startsWith('workspace:')) {
        continue;
      }
      users.set(dep, [...(users.get(dep) ?? []), { path, range }]);
    }
  }
  for (const [dep, uses] of users) {
    if (uses.length < 2) {
      continue;
    }
    for (const { path, range } of uses.filter((u) => u.range !== 'catalog:')) {
      fail(
        'catalog',
        `${path}: ${dep} is used by ${uses.length} packages, so use "catalog:" (found "${range}")`
      );
    }
  }
}

const IMPORT_SPECIFIER =
  /^\s*(?:import|export)\s+(?!type\b)(?:[^'"]*?\sfrom\s+)?['"](?<specifier>[^'"]+)['"]/gmu;

function resolveCoreAlias(specifier: string): string | undefined {
  const base = join(
    'packages/core/src',
    specifier.slice(2).replace(/\.js$/u, '')
  );
  return [`${base}.ts`, join(base, 'index.ts')].find((path) =>
    existsSync(path)
  );
}

// Modules re-exported from @xtarterize/core/plain must not reach `effect` (ADR 036).
function checkPlainEntryIsEffectFree(): void {
  const entry = 'packages/core/src/plain.ts';
  const parents = new Map<string, string>([[entry, '']]);
  const queue = [entry];
  for (let file = queue.shift(); file; file = queue.shift()) {
    for (const [, specifier] of readFileSync(file, 'utf8').matchAll(
      IMPORT_SPECIFIER
    )) {
      if (specifier === 'effect' || specifier.startsWith('effect/')) {
        const chain = [file];
        for (let p = parents.get(file); p; p = parents.get(p)) {
          chain.unshift(p);
        }
        fail('plain-entry', `${chain.join(' -> ')} imports ${specifier}`);
        continue;
      }
      const resolved = specifier.startsWith('@/')
        ? resolveCoreAlias(specifier)
        : undefined;
      if (resolved && !parents.has(resolved)) {
        parents.set(resolved, file);
        queue.push(resolved);
      }
    }
  }
}

const ADR_NAME = /^\d{3}-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/u;
const ADR_MAX_WORDS = 550;
const ADR_INDEX = 'docs/ADRs/README.md';
const ADR_CITATION = /ADR[-\s](?<number>\d{3})(?!\d)/gu;
const ADR_CITING_FILE = /\.(?:[cm]?[jt]sx?|astro|grit|json)$/u;
const ADR_LINK = /\]\((?<target>[^)\s]+)(?:\s[^)]*)?\)/gu;

interface AdrRecord {
  number: string;
  path: string;
  relative: string;
}

function listAdrRecords(): Array<AdrRecord> {
  return listFiles('docs/ADRs')
    .filter((path) => !path.endsWith('README.md'))
    .map((path) => ({
      number: (path.split('/').at(-1) ?? path).slice(0, 3),
      path,
      relative: path.slice('docs/ADRs/'.length),
    }));
}
// A path into this repository. Tool config names the decision is about, such as
// `oxlint.config.ts`, and extension conventions, such as `.spec.ts`, are fine.
const REPO_PATH = /`[^`\s]*\b(?:packages|apps|src|test|scripts)\/[^`]*`/u;

function checkAdrs(records: Array<AdrRecord>): void {
  for (const record of records) {
    const path = record.path;
    const name = path.split('/').at(-1) ?? path;
    const text = readFileSync(path, 'utf8');
    if (!ADR_NAME.test(name)) {
      fail('adr', `${path}: name it NNN-short-title.md`);
    }
    if (text.includes('```')) {
      fail(
        'adr',
        `${path}: no code fences; record the decision, not the implementation`
      );
    }
    const pathMatch = text.match(REPO_PATH);
    if (pathMatch) {
      fail(
        'adr',
        `${path}: no repository paths or file names (${pathMatch[0]}); they go stale`
      );
    }
    const words = text.split(/\s+/u).filter(Boolean).length;
    if (words > ADR_MAX_WORDS) {
      fail('adr', `${path}: ${words} words; keep records under about 500`);
    }
    if (!/status/iu.test(text.split('\n').slice(0, 12).join('\n'))) {
      fail('adr', `${path}: state a Status near the top`);
    }
  }
}

// Every record must be listed in the index in docs/ADRs/README.md, and every
// file the index links to must exist. Records in subdirectories count, so the
// index is the full map of where decisions live.
function checkAdrIndex(records: Array<AdrRecord>): void {
  const listed = new Set(
    [...readFileSync(ADR_INDEX, 'utf8').matchAll(ADR_LINK)]
      .map((match) => match.groups?.target?.split('#')[0].replace(/^\.\//u, ''))
      .filter(
        (target): target is string =>
          target !== undefined &&
          target !== '' &&
          !target.startsWith('http://') &&
          !target.startsWith('https://')
      )
  );
  for (const record of records) {
    if (!listed.has(record.relative)) {
      fail(
        'adr',
        `${record.path}: not listed in ${ADR_INDEX}; add one line with its number, title, and link`
      );
    }
  }
  for (const target of listed) {
    if (!existsSync(join('docs/ADRs', target))) {
      fail(
        'adr',
        `${ADR_INDEX}: links ${target}, which does not exist; add the record or remove the line`
      );
    }
  }
}

// ADR numbers cited in code must have a record in some area. Numbers repeat
// across areas, so a citation passes when any area has it. Changelogs and the
// records themselves are not checked, as they may cite retired numbers.
function checkAdrCitations(records: Array<AdrRecord>): void {
  const known = new Set(records.map((record) => record.number));
  const roots = ['apps', 'packages'].flatMap((root) =>
    readdirSync(root).map((name) => join(root, name, 'src'))
  );
  const files = [
    ...roots.flatMap(listFiles),
    ...listFiles('scripts'),
    'biome.json',
  ].filter((path) => ADR_CITING_FILE.test(path) && existsSync(path));
  const reported = new Set<string>();
  for (const path of files) {
    for (const match of readFileSync(path, 'utf8').matchAll(ADR_CITATION)) {
      const number = match.groups?.number;
      if (!number || known.has(number)) {
        continue;
      }
      const key = `${path} ADR-${number}`;
      if (!reported.has(key)) {
        reported.add(key);
        fail(
          'adr',
          `${path}: cites ADR-${number} but no record has that number; add a record under docs/ADRs/ or correct the number`
        );
      }
    }
  }
}

function git(args: Array<string>): string | undefined {
  try {
    return execFileSync('git', args, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
  } catch {
    return undefined;
  }
}

function compareBase(): string | undefined {
  const fromEnv = process.env.TEST_CHANGED_SINCE;
  if (fromEnv) {
    return fromEnv;
  }
  return git(['merge-base', 'HEAD', 'origin/main'])?.trim() || undefined;
}

// Changelogs are append-only: new releases go on top, existing entries never change.
function checkChangelogsAppendOnly(): void {
  const base = compareBase();
  if (!base) {
    console.log(
      'SKIP [changelog] no TEST_CHANGED_SINCE and no origin/main to compare with'
    );
    return;
  }
  const changelogs = [
    'apps/docs/src/content/docs/xtarterize/changelog.mdx',
    ...['apps', 'packages'].flatMap((root) =>
      readdirSync(root).map((name) => join(root, name, 'CHANGELOG.md'))
    ),
  ].filter((path) => existsSync(path));
  for (const path of changelogs) {
    const before = git(['show', `${base}:${path}`]);
    const firstEntry = before?.indexOf('\n## ') ?? -1;
    if (!before || firstEntry < 0) {
      continue;
    }
    if (!readFileSync(path, 'utf8').endsWith(before.slice(firstEntry))) {
      fail(
        'changelog',
        `${path}: existing entries changed since ${base}; add new releases at the top only`
      );
    }
  }
}

// Shipped source: what users get from xtarterize and create-xtarter-app.
const SHIPPED_SOURCE =
  /^(?:apps\/(?:xtarterize|create-xtarter-app)|packages\/[^/]+)\/src\/(?!.*\.test\.ts$)/u;

// A change to shipped source needs a changeset, so the release notes and version bump cannot
// be forgotten. `pnpm changeset --empty` records that a change is not user-facing.
function checkChangesetPresent(): void {
  const base = compareBase();
  if (!base) {
    console.log(
      'SKIP [changeset] no TEST_CHANGED_SINCE and no origin/main to compare with'
    );
    return;
  }
  const changed = (
    git(['diff', '--name-only', '--diff-filter=AMR', base]) ?? ''
  ).split('\n');
  const untracked = (
    git(['ls-files', '--others', '--exclude-standard']) ?? ''
  ).split('\n');
  const touched = [...changed, ...untracked].filter(Boolean);
  const shipped = touched.filter((path) => SHIPPED_SOURCE.test(path));
  const changesets = touched.filter(
    (path) =>
      path.startsWith('.changeset/') &&
      path.endsWith('.md') &&
      !path.endsWith('README.md')
  );
  if (shipped.length > 0 && changesets.length === 0) {
    fail(
      'changeset',
      `${shipped[0]} and ${shipped.length - 1} more shipped files changed since ${base} with no changeset; run \`pnpm changeset\` (patch for fixes, minor for features), or \`pnpm changeset --empty\` if users see no change`
    );
  }
}

const DLX_COMMAND =
  /^\s*(?:npx|bunx|pnpx|pnpm (?:dlx|create)|npm (?:create|init|exec)|yarn (?:dlx|create)|bun create)\s/u;
const SYNOPSIS_PLACEHOLDER = /[[<]/u;

// Run-remote and scaffold commands render per package manager through <AllPackageManagers>.
// Synopsis lines with [optional] or <required> placeholders stay plain fences.
function checkDocsCommandFences(): void {
  const docs = listFiles('apps/docs/src/content/docs').filter((p) =>
    p.endsWith('.mdx')
  );
  for (const path of docs) {
    const text = readFileSync(path, 'utf8');
    for (const match of text.matchAll(/```[^\n]*\n(?<body>[\s\S]*?)```/gu)) {
      for (const line of (match.groups?.body ?? '').split('\n')) {
        if (DLX_COMMAND.test(line) && !SYNOPSIS_PLACEHOLDER.test(line)) {
          fail(
            'docs-commands',
            `${relative('.', path)}: use <AllPackageManagers> for "${line.trim()}"`
          );
        }
      }
    }
  }
}

const manifests = readManifests();
checkWorkspaceBoundaries(manifests);
checkCatalog(manifests);
checkPlainEntryIsEffectFree();
const adrRecords = listAdrRecords();
checkAdrs(adrRecords);
checkAdrIndex(adrRecords);
checkAdrCitations(adrRecords);
checkChangelogsAppendOnly();
checkChangesetPresent();
checkDocsCommandFences();

if (failures.length > 0) {
  for (const failure of failures) {
    console.error(failure);
  }
  process.exit(1);
}
console.log('PASS repository rules');
