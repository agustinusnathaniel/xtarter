import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { text } from 'node:stream/consumers';

/** Below the test timeout, so a command that hangs fails with its output. */
const COMMAND_TIMEOUT_MS = 150_000;

const REPO_ROOT = path.resolve(import.meta.dirname, '../..');

/** What a user's shell would have: none of this repo's tools, no test runner variables. */
function userEnv(): NodeJS.ProcessEnv {
  const { HOME, PATH = '', XTARTER_E2E_BIN: bin } = process.env;
  if (!bin) {
    throw new Error('Run the journeys with `pnpm test:e2e`');
  }
  const systemPath = PATH.split(path.delimiter).filter(
    (dir) => !dir.startsWith(REPO_ROOT)
  );
  return {
    CI: '1',
    // Committing needs an author, and a CI machine has none configured.
    GIT_AUTHOR_EMAIL: 'e2e@example.test',
    GIT_AUTHOR_NAME: 'e2e',
    GIT_COMMITTER_EMAIL: 'e2e@example.test',
    GIT_COMMITTER_NAME: 'e2e',
    HOME,
    NO_COLOR: '1',
    // The Node running the tests, which may live inside this repo.
    PATH: [bin, path.dirname(process.execPath), ...systemPath].join(
      path.delimiter
    ),
  };
}

export interface CommandOutcome {
  code: number | null;
  stderr: string;
  stdout: string;
}

/** Run one command line in `cwd`, as a user without a terminal would. */
export async function sh(
  cwd: string,
  commandLine: string
): Promise<CommandOutcome> {
  const [command, ...args] = commandLine.split(' ');
  const child = spawn(command, args, {
    cwd,
    env: userEnv(),
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: COMMAND_TIMEOUT_MS,
  });
  const [stdout, stderr, [code]] = await Promise.all([
    text(child.stdout),
    text(child.stderr),
    once(child, 'close'),
  ]);
  return { code, stderr, stdout };
}

/** Run a command that must succeed; a failure shows its whole output. */
export async function shOk(cwd: string, commandLine: string): Promise<string> {
  const { code, stderr, stdout } = await sh(cwd, commandLine);
  if (code !== 0) {
    throw new Error(
      `\`${commandLine}\` exited with ${code}\n${stdout}\n${stderr}`
    );
  }
  return stdout;
}

/** A directory for one journey, and the function that removes it. */
export async function journeyDir(): Promise<{
  dir: string;
  remove: () => Promise<void>;
}> {
  const dir = await realpath(
    await mkdtemp(path.join(tmpdir(), 'xtarter-e2e-'))
  );
  return { dir, remove: () => rm(dir, { force: true, recursive: true }) };
}

/** Commit everything, with the project's Git hooks on. */
export async function commitAll(
  app: string,
  message: string
): Promise<CommandOutcome> {
  await writeFile(path.join(app, '..', 'message'), message);
  await shOk(app, 'git add --all');
  return sh(app, 'git commit --quiet --file=../message');
}

/** Turn a new app into the GitHub project a user would run xtarterize on. */
export async function commitAsGitHubProject(app: string): Promise<void> {
  await mkdir(path.join(app, '.github'));
  await writeFile(path.join(app, '.github', 'CODEOWNERS'), '');
  await shOk(app, 'git init --quiet');
  await shOk(app, 'git add --all');
  await shOk(app, 'git commit --quiet --message start');
}

/** Run a command line in a real terminal and type `answer` once `prompt` shows. */
export async function inTerminal(
  cwd: string,
  commandLine: string,
  { answer, prompt }: { answer: string; prompt: string }
): Promise<{ code: number | null; output: string }> {
  // CI turns prompts off.
  const { CI: _ci, ...env } = userEnv();
  // `script` opens a terminal with no size, which wraps every character.
  const sized = `stty cols 100 rows 40 && ${commandLine}`;
  const child = spawn('script', ['-qec', sized, '/dev/null'], {
    cwd,
    env: { ...env, TERM: 'xterm' },
    stdio: ['pipe', 'pipe', 'inherit'],
    timeout: COMMAND_TIMEOUT_MS,
  });
  let output = '';
  let answered = false;
  child.stdout.setEncoding('utf8');
  child.stdout.on('data', (chunk: string) => {
    output += chunk;
    if (!answered && output.includes(prompt)) {
      answered = true;
      child.stdin.write(answer);
    }
  });
  const [code] = await once(child, 'close');
  return { code, output };
}
