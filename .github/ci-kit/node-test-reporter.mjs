// A node:test reporter for the Tests portal: what was tested, one row per test file with its counts, and every
// failed test by name. It writes the json `kit.mjs detail --json` reads.
//
//   node --test --test-reporter=spec --test-reporter-destination=stdout \
//        --test-reporter=./.github/ci-kit/node-test-reporter.mjs --test-reporter-destination=ci-tests.json
//
// A workflow does not spell that out. It runs a package's own test script with the reporter added, so the flags
// of the suite stay in package.json and nowhere else:
//
//   node .github/ci-kit/node-test-reporter.mjs run <out.json> <script> [<package folder>]
//
// `<script>` must be a `node --test ...` line; the exit code is the suite's. Node 22 or newer.
//
// Why not node's own junit reporter: on node 22 it names no file, so a whole suite would be one row called "test".
// The same file in every repo that tests with node:test (proxa-operations, proxa-identity). No dependencies.
import { relative, isAbsolute, resolve, join, dirname } from 'node:path';
import { readFileSync, realpathSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const MAX_MESSAGE = 500;

// the path as the repo knows it, whatever folder the suite ran from
const nameOf = (file, cwd) => (isAbsolute(file) && !relative(cwd, file).startsWith('..') ? relative(cwd, file) : file);

// what went wrong, in a line or two: the assertion's own words, not the stack
function messageOf(error) {
  const cause = error?.cause;
  const text = (cause && typeof cause === 'object' ? cause.message : cause) ?? error?.message ?? '';
  return String(text).trim().slice(0, MAX_MESSAGE);
}

// folds the runner's events into the detail. `add(event)` for each one, `result()` at the end
export function collector(cwd = process.cwd()) {
  const files = new Map(); // file -> { name, passed, failed, skipped }
  const open = new Map();  // file -> the names of the tests that are running, by depth, and how many each started
  const failures = [];

  const rowOf = (file) => {
    if (!files.has(file)) files.set(file, { name: nameOf(file, cwd), passed: 0, failed: 0, skipped: 0 });
    return files.get(file);
  };
  const stackOf = (file) => {
    if (!open.has(file)) open.set(file, { names: [], children: [] });
    return open.get(file);
  };

  function add({ type, data }) {
    const file = data?.file;
    if (typeof file !== 'string' || !file) return;
    const depth = Number.isInteger(data.nesting) ? data.nesting : 0;
    const stack = stackOf(file);

    if (type === 'test:start') {
      stack.names.length = depth;
      stack.names[depth] = String(data.name ?? '');
      stack.children[depth] = 0;
      if (depth > 0) stack.children[depth - 1] = (stack.children[depth - 1] ?? 0) + 1;
      return;
    }
    if (type !== 'test:pass' && type !== 'test:fail') return;

    // a describe block, or a test that only holds other tests, is not itself something that was tested: its
    // children are counted, and "1 subtest failed" would count the same failure twice
    const holdsOthers = data.details?.type === 'suite' || (stack.children[depth] ?? 0) > 0;
    stack.children[depth] = 0;
    if (holdsOthers) return;

    const row = rowOf(file);
    if (data.skip !== undefined || data.todo !== undefined) row.skipped += 1;
    else if (type === 'test:pass') row.passed += 1;
    else {
      row.failed += 1;
      // a file that could not even be loaded fails as one test named after itself
      const own = [...stack.names.slice(0, depth), String(data.name ?? '')].filter(Boolean);
      const path = own.length === 1 && nameOf(own[0], cwd) === row.name ? [] : own;
      failures.push({ name: [row.name, ...path].join(' > '), message: messageOf(data.details?.error) });
    }
  }

  function result() {
    const items = [...files.values()].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
      .map((row) => ({ ...row, status: row.failed ? 'failed' : row.passed ? 'passed' : 'skipped' }));
    const summary = { total: 0, passed: 0, failed: 0, skipped: 0 };
    for (const row of items) {
      for (const key of ['passed', 'failed', 'skipped']) summary[key] += row[key];
      summary.total += row.passed + row.failed + row.skipped;
    }
    return { summary, items, failures };
  }

  return { add, result };
}

export default async function* reporter(source) {
  const seen = collector();
  for await (const event of source) seen.add(event);
  yield `${JSON.stringify(seen.result())}\n`;
}

// `run <out.json> <script> [<package folder>]`: the package's script, with this reporter next to the usual one
function run([out, script, folder = '.']) {
  if (!out || !script) {
    console.error('usage: node-test-reporter.mjs run <out.json> <script> [<package folder>]');
    return 2;
  }
  const dir = resolve(folder);
  let line;
  try {
    line = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).scripts?.[script];
  } catch (e) {
    console.error(`node-test-reporter: cannot read ${join(dir, 'package.json')} (${e.message})`);
    return 2;
  }
  // `VAR=value` words in front of it are kept where they are: they are the script's own environment
  const rest = /^((?:[A-Za-z_][A-Za-z0-9_]*=\S*\s+)*)node\s+--test(\s.*)?$/.exec(String(line ?? '').trim());
  if (!rest) {
    console.error(`node-test-reporter: the script "${script}" of ${join(dir, 'package.json')} is not a "node --test ..." line`);
    return 2;
  }
  const quote = (text) => `'${text.replaceAll("'", "'\\''")}'`;
  // node does not make the folder of a reporter's destination, and says nothing when it is missing
  mkdirSync(dirname(resolve(out)), { recursive: true });
  const reporters = `--test-reporter=spec --test-reporter-destination=stdout --test-reporter=${quote(fileURLToPath(import.meta.url))}`
    + ` --test-reporter-destination=${quote(resolve(out))}`;
  // through a shell on purpose: this is the package's own script line, run the way `npm run` runs it
  // nosemgrep: javascript.lang.security.audit.spawn-shell-true.spawn-shell-true
  const ran = spawnSync(`${rest[1]}node --test ${reporters}${rest[2] ?? ''}`, { cwd: dir, shell: true, stdio: 'inherit' });
  return ran.status ?? 1;
}

const isEntryPoint = () => {
  try {
    return import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href;
  } catch {
    return false;
  }
};
if (isEntryPoint()) {
  const [command, ...args] = process.argv.slice(2);
  process.exit(command === 'run' ? run(args) : (console.error('usage: node-test-reporter.mjs run <out.json> <script> [<package folder>]'), 2));
}
