#!/usr/bin/env node
// The migrations check of proxa-lp. The site keeps its content in Postgres through Payload, and `payload migrate`
// (the files in src/migrations) is what changes the structure of a database that is not a developer's own.
// Three things, on a throwaway Postgres:
//   1. every migration of the pull request applies to an empty database;
//   2. on a database that develop's own `payload migrate` built, the pull request's applies the new ones on top;
//   3. no migration develop already has was edited, renamed or removed. Payload records a migration by its name
//      and never runs it twice, so a database that ran the old text would never get the new one.
//
//   CI_PG=postgres://proxa:proxa@localhost:5432/proxa_ci node .github/ci-kit/migrations.mjs --base <develop checkout>
//
// CI_PG is any database of the throwaway server; the script makes its own two next to it. Both checkouts need
// their packages installed. Writes ci-migrations.json for `kit.mjs detail --json`. Exit 1 when one of the three
// does not hold.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const at = process.argv.indexOf('--base');
const base = at > 0 && process.argv[at + 1] ? resolve(process.argv[at + 1]) : null;
const MIGRATIONS = 'src/migrations';
const CLI = 'node_modules/payload/bin.js';

const admin = new URL(process.env.CI_PG ?? '');
if (!['localhost', '127.0.0.1'].includes(admin.hostname)) throw new Error('CI_PG must point at a throwaway postgres on localhost');

// the client Payload's own database adapter uses
const pg = createRequire(join(root, 'node_modules/@payloadcms/db-postgres/package.json'))('pg');

const urlFor = (database) => Object.assign(new URL(admin), { pathname: `/${database}` }).href;

async function query(database, text) {
  const client = new pg.Client({ connectionString: database ? urlFor(database) : admin.href });
  await client.connect();
  try {
    return (await client.query(text)).rows;
  } finally {
    await client.end();
  }
}

// the migrations Payload would read from a checkout: every .ts or .js in the folder but the index, by name
const filesOf = (from) => (existsSync(join(from, MIGRATIONS))
  ? readdirSync(join(from, MIGRATIONS)).filter((f) => /\.(ts|js)$/.test(f) && !/^index\.(ts|js)$/.test(f)).sort()
  : []);
const nameOf = (file) => file.split('.')[0];

// `payload migrate` of one checkout against one database, as `npm run ci` runs it. The values are made up, and
// they are given here so that no .env file on the way can point the command anywhere else
function migrate(from, database) {
  const ran = spawnSync(process.execPath, [join(from, CLI), 'migrate'], {
    cwd: from, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 5 * 60 * 1000,
    env: { ...process.env, DATABASE_URL: urlFor(database), PAYLOAD_SECRET: 'ci-only-not-a-real-secret', PREVIEW_SECRET: 'ci-only-not-a-real-secret' },
  });
  const output = `${ran.stdout ?? ''}${ran.stderr ?? ''}`;
  process.stdout.write(output);
  if (ran.status !== 0) {
    const last = output.replace(/\u001b\[[0-9;]*m/g, '').trim().split('\n').slice(-6).join(' | ');
    throw new Error(`payload migrate ${ran.error ? `did not run (${ran.error.message})` : `ended with ${ran.status ?? ran.signal}`}: ${last}`);
  }
}

// which of these migrations the database says it ran
async function missingIn(database, files) {
  const ran = new Set((await query(database, 'select name from payload_migrations')).map((row) => row.name));
  return files.map(nameOf).filter((name) => !ran.has(name));
}

const items = [];
const failures = [];
const row = (name, ok, message) => {
  items.push({ name, status: ok ? 'passed' : 'failed', passed: ok ? 1 : 0, failed: ok ? 0 : 1, skipped: 0 });
  if (!ok) failures.push({ name, message });
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${ok ? '' : `: ${message}`}`);
};
const attempt = async (name, run) => {
  try {
    row(name, true, await run());
  } catch (e) {
    row(name, false, String(e?.message ?? e));
  }
};

const stamp = Date.now().toString(36);
const head = filesOf(root);

await attempt(`on an empty database: ${head.length} migrations`, async () => {
  const database = `ci_mig_empty_${stamp}`;
  await query(null, `create database ${database}`);
  migrate(root, database);
  const missing = await missingIn(database, head);
  if (missing.length) throw new Error(`these were not applied: ${missing.join(', ')}`);
});

if (!base || !existsSync(join(base, MIGRATIONS)) || !existsSync(join(base, CLI))) {
  console.log('no checkout of develop with migrations and packages to compare with: only the empty database was tried');
} else {
  const before = filesOf(base);
  for (const file of before) {
    const same = head.includes(file) && readFileSync(join(root, MIGRATIONS, file), 'utf8') === readFileSync(join(base, MIGRATIONS, file), 'utf8');
    row(`unchanged since develop: ${file}`, same, head.includes(file)
      ? 'develop already has this file and its text is different now. Put it back and write a new migration.'
      : 'develop has this file and the pull request does not. A migration that may have run is never removed or renamed.');
  }
  const added = head.filter((file) => !before.includes(file));
  await attempt(`on top of develop's schema: ${added.length ? added.map(nameOf).join(', ') : 'nothing new'}`, async () => {
    const database = `ci_mig_base_${stamp}`;
    await query(null, `create database ${database}`);
    try {
      migrate(base, database);
    } catch (e) {
      throw new Error(`develop's own migrations did not apply, so nothing could be tried on top of them. ${e.message}`);
    }
    migrate(root, database);
    const missing = await missingIn(database, head);
    if (missing.length) throw new Error(`these were not applied: ${missing.join(', ')}`);
  });
}

const failed = failures.length;
writeFileSync('ci-migrations.json', JSON.stringify({
  summary: { total: items.length, passed: items.length - failed, failed, skipped: 0 }, items, failures,
}));
process.exit(failed ? 1 : 0);
