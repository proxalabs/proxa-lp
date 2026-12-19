#!/usr/bin/env node
// The CI kit: what a workflow runs to ask the Tests portal what to test, to gate the merge and to report the run.
// The same bytes in every repo (the portal shows the hash), next to that repo's own checks.json. No dependencies,
// node 20 or newer. The design is in proxa-operations: docs/superpowers/specs/2026-12-16-tests-portal-design.md.
//
//   node .github/ci-kit/kit.mjs <command>
//
//   plan       asks the portal what to run, then writes (and prints) the job outputs `states`, `api` and `source`.
//              on any failure the defaults of checks.json are used. always exit 0.
//   detail     --check <id> [--shard <n>] (--junit <glob> | --json <file> | --sarif <file> | --audit <file> | --steps <json>)
//              writes ci-detail-<id>[-<n>].json, what the check tested: from junit xml, a ready json, the sarif of
//              a scanner (gitleaks, semgrep, trivy), the json of npm audit, pip-audit or composer audit, or the
//              steps of the job as [[name, outcome], ...] where there is no report to read.
//   api-diff   --base <file> --head <file>
//              compares two endpoint inventories under CI_API (the plan's `api` output) and writes
//              ci-detail-api-exists.json and ci-api.json. exit 1 when a removal or change blocks.
//   gate       the `ci ok` rule, from NEEDS (toJSON(needs)) and CI_STATES (the plan's `states` output).
//              exit 1 when not ok.
//   report     posts the run: NEEDS, CI_STATES, CI_SOURCE (the plan's `source` output), the files under
//              ./ci-details/, and from the GitHub API the pull request's commits and the run's jobs.
//              always exit 0.
//   pr-closed  posts who merged and who approved a closed pull request. always exit 0.
//
// plan, report and pr-closed talk to the portal with the run's GitHub id token (the job needs `id-token: write`),
// and read GITHUB_REPOSITORY, GITHUB_EVENT_PATH and GITHUB_RUN_ID; report and pr-closed also GITHUB_TOKEN, and
// report GITHUB_RUN_ATTEMPT and GITHUB_SERVER_URL. CI_PORTAL_URL moves the portal, CI_PORTAL_TIMEOUT_MS (10000)
// is the limit of every call out, CI_PORTAL_RETRY_MS (3000) the pause before the one retry of a call to the portal.
// Exit 2 is wrong usage or a file that cannot be read.
import { readFileSync, writeFileSync, appendFileSync, readdirSync, statSync, realpathSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';

const KIT = 1;
const PORTAL = 'https://operation.proxalabs.com';
const GITHUB_API = 'https://api.github.com';
const STATES = ['required', 'report', 'off'];
const STATE_WORDS = { required: 'Required', report: 'Report only', off: 'Off' };
// what one check may carry in a report (design §5.2)
const MAX_ITEMS = 3000;
const MAX_FAILURES = 200;
const MAX_MESSAGE = 500;
const MAX_NAME = 300;
// the portal refuses a body over 2 MB
const MAX_BODY = 1_900_000;

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const list = (v) => (Array.isArray(v) ? v : []);
const isState = (v) => STATES.includes(v);
const count = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);

// text the portal can store: no NUL (postgres refuses it), no half of a surrogate pair, cut to a length
function clean(value, max) {
  const text = String(value ?? '').replaceAll('\u0000', '').trim();
  return (text.length > max ? text.slice(0, max) : text).toWellFormed();
}

// ---- the selection: which checks run, and whether they block ----

// the checks of a catalog; an entry without an id is not a check
const checksOf = (catalog) => list(catalog?.checks).filter((c) => isObject(c) && typeof c.id === 'string' && c.id);

// a check with no usable default is required: a typo in the catalog must not switch a check off
const defaultOf = (check) => (!check.locked && isState(check.default) ? check.default : 'required');

// locked wins, then what was selected, then the default
const stateOf = (check, states) => (!check.locked && isState(states?.[check.id]) ? states[check.id] : defaultOf(check));

// how much a changed input or output weighs next to a removed endpoint: `changes` on the api-exists check of the
// catalog (required, report or off). The portal does not choose this one. Without it a change weighs what a removal does
function changesOfCatalog(catalog) {
  const changes = checksOf(catalog).find((check) => check.id === 'api-exists')?.changes;
  return isState(changes) ? { changes } : {};
}

export function planDefaults(catalog) {
  const checks = {};
  for (const check of checksOf(catalog)) checks[check.id] = defaultOf(check);
  // a repo with no api-exists check has nothing to compare
  return { source: 'defaults', checks, api: { default: checks['api-exists'] ?? 'off', overrides: {}, approved: [], ...changesOfCatalog(catalog) } };
}

// the portal's answer, held to the catalog: only the checks the repo has, only real states
export function normalizePlan(catalog, answer) {
  const sent = isObject(answer) && isObject(answer.checks) ? answer.checks : {};
  const checks = {};
  for (const check of checksOf(catalog)) checks[check.id] = stateOf(check, sent);
  const api = isObject(answer) && isObject(answer.api) ? answer.api : {};
  const overrides = {};
  for (const [key, state] of Object.entries(isObject(api.overrides) ? api.overrides : {})) {
    if (isState(state)) overrides[key] = state;
  }
  const approved = list(api.approved).filter((key) => typeof key === 'string');
  return { source: 'portal', checks, api: { default: checks['api-exists'] ?? 'off', overrides, approved, ...changesOfCatalog(catalog) } };
}

// ---- junit: what a suite tested ----

const ENTITIES = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };

// &lt; &#10; &#x1F600; and the like. what is not a real character reference stays as written
function decodeEntities(text) {
  if (!text.includes('&')) return text;
  return text.replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z]{2,4});/gi, (whole, ref) => {
    if (ref[0] !== '#') return ENTITIES[ref.toLowerCase()] ?? whole;
    const code = /^#x/i.test(ref) ? parseInt(ref.slice(2), 16) : parseInt(ref.slice(1), 10);
    const real = code > 0 && code <= 0x10ffff && (code < 0xd800 || code > 0xdfff);
    return real ? String.fromCodePoint(code) : whole;
  });
}

// where the tag that starts before `from` ends: its ">" outside any quoted value, or -1
function tagEnd(xml, from) {
  let quote = '';
  for (let i = from; i < xml.length; i++) {
    const c = xml[i];
    if (quote) {
      if (c === quote) quote = '';
    } else if (c === '"' || c === "'") quote = c;
    else if (c === '>') return i;
  }
  return -1;
}

// the name="value" pairs of one tag, in any order, entities decoded. what is not a pair is stepped over
function attrsOf(text) {
  const attrs = Object.create(null);
  const pair = /\s*(?:([^\s=/"']+)\s*=\s*(?:"([^"]*)"|'([^']*)')|\S+)/y;
  for (let m = pair.exec(text); m; m = pair.exec(text)) {
    if (m[1]) attrs[m[1].toLowerCase()] = decodeEntities(m[2] ?? m[3]);
  }
  return attrs;
}

// walks an xml text, calling back for each tag and each run of text. tolerant on purpose: comments and
// declarations are stepped over, a bare "<" is text, and a tag that never ends is where the walk stops
function scanXml(xml, on) {
  let at = 0;
  while (at < xml.length) {
    const lt = xml.indexOf('<', at);
    if (lt === -1) return on.text(xml.slice(at), false);
    if (lt > at) on.text(xml.slice(at, lt), false);
    if (xml.startsWith('<![CDATA[', lt)) {
      const end = xml.indexOf(']]>', lt);
      on.text(xml.slice(lt + 9, end === -1 ? xml.length : end), true);
      at = end === -1 ? xml.length : end + 3;
    } else if (xml.startsWith('<!--', lt)) {
      const end = xml.indexOf('-->', lt);
      at = end === -1 ? xml.length : end + 3;
    } else if (xml[lt + 1] === '?' || xml[lt + 1] === '!') {
      const end = xml.indexOf('>', lt);
      at = end === -1 ? xml.length : end + 1;
    } else if (!/[A-Za-z_/]/.test(xml[lt + 1] ?? '')) {
      on.text('<', true);
      at = lt + 1;
    } else {
      const end = tagEnd(xml, lt + 1);
      if (end === -1) return;
      const tag = /^(\/?)([^\s/]+)([\s\S]*)$/.exec(xml.slice(lt + 1, end));
      at = end + 1;
      if (!tag) continue;
      if (tag[1]) on.close(tag[2].toLowerCase());
      else on.open(tag[2].toLowerCase(), attrsOf(tag[3]), tag[3].trimEnd().endsWith('/'));
    }
  }
}

// junit xml as pytest, vitest, node:test, phpunit and pest write it -> counts, one item per test file, the failures.
// never throws: whatever could be read counts, the rest is left out. `root` is cut from the front of file paths.
export function parseJunit(xml, { root = '' } = {}) {
  const summary = { total: 0, passed: 0, failed: 0, skipped: 0 };
  const groups = new Map();
  const failures = [];
  // the <testsuite>s around the current tag, the open <testcase>, and whether we are inside its <failure>
  const suites = [];
  let test = null;
  let inFailure = false;

  const relative = (file) => (root && file.startsWith(`${root}/`) ? file.slice(root.length + 1) : file);
  const finish = () => {
    if (!test) return;
    const status = test.failed ? 'failed' : test.skipped ? 'skipped' : 'passed';
    const group = clean(test.group, MAX_NAME);
    if (!groups.has(group)) groups.set(group, { name: group, passed: 0, failed: 0, skipped: 0 });
    groups.get(group)[status] += 1;
    summary.total += 1;
    summary[status] += 1;
    if (test.failed) {
      failures.push({
        name: clean([...test.path, test.name].join(' > '), MAX_NAME),
        message: clean(test.message, MAX_MESSAGE) || clean(test.body, MAX_MESSAGE),
      });
    }
    test = null;
    inFailure = false;
  };

  scanXml(String(xml ?? ''), {
    open(name, attrs, selfClosing) {
      if (name === 'testsuite') {
        if (!selfClosing) suites.push({ name: attrs.name ?? '', file: attrs.file ?? '' });
      } else if (name === 'testcase') {
        // a testcase that never closed ends where the next one starts
        finish();
        // pest writes the test after the file ("tests/Feature/HomeTest.php::it shows the page"): the file is the item
        const file = (attrs.file || suites.findLast((s) => s.file)?.file || '').split('::')[0];
        // where the test sits, for the name of a failure. reporters that nest suites (node:test, phpunit) give a
        // file, or like node 22 the constant classname "test": there the suites are the describe blocks. the
        // others (pytest, vitest) wrap everything in one suite and put the module or file in the classname
        const nested = file || !attrs.classname || attrs.classname === 'test';
        test = {
          group: file ? relative(file) : attrs.classname || suites.at(-1)?.name || 'tests',
          path: nested ? suites.map((s) => s.name).filter(Boolean) : [attrs.classname],
          name: attrs.name ?? '', failed: false, skipped: false, message: '', body: '',
        };
        if (selfClosing) finish();
      } else if ((name === 'failure' || name === 'error') && test) {
        test.failed = true;
        test.message ||= attrs.message ?? '';
        inFailure = !selfClosing;
      } else if (name === 'skipped' && test) {
        test.skipped = true;
      }
    },
    close(name) {
      if (name === 'testcase') finish();
      else if (name === 'failure' || name === 'error') inFailure = false;
      else if (name === 'testsuite') {
        finish();
        suites.pop();
      }
    },
    // the text of a failure stands in when it has no message; a stack trace is not kept whole
    text(chunk, raw) {
      if (inFailure && test && test.body.length < 8 * MAX_MESSAGE) test.body += raw ? chunk : decodeEntities(chunk);
    },
  });
  finish();

  const items = [...groups.values()].map((g) => ({
    name: g.name, status: g.failed ? 'failed' : g.passed ? 'passed' : 'skipped', passed: g.passed, failed: g.failed, skipped: g.skipped,
  }));
  return { summary, items, failures };
}

// ---- scanners and audits: what they found ----

// the sarif a scanner writes (gitleaks, semgrep, trivy) -> one row per rule that found something, and each finding
// by where it is. A clean scan is an empty detail with a total of 0. Never throws.
export function parseSarif(sarif) {
  const rules = new Map();
  const failures = [];
  for (const run of list(sarif?.runs).filter(isObject)) {
    for (const result of list(run.results).filter(isObject)) {
      // a finding the code itself waves off (semgrep's nosemgrep) is still written, marked as suppressed: the
      // scanner does not count it, so neither does the portal
      if (list(result.suppressions).length) continue;
      const rule = clean(result.ruleId ?? result.rule?.id, 200) || 'finding';
      const place = list(result.locations).filter(isObject)[0]?.physicalLocation;
      const file = clean(place?.artifactLocation?.uri, 200);
      const line = Number.isInteger(place?.region?.startLine) ? `:${place.region.startLine}` : '';
      rules.set(rule, (rules.get(rule) ?? 0) + 1);
      failures.push({ name: clean(file ? `${rule} at ${file}${line}` : rule, MAX_NAME), message: clean(result.message?.text, MAX_MESSAGE) });
    }
  }
  const items = [...rules].map(([name, found]) => ({ name, status: 'failed', passed: 0, failed: found, skipped: 0 }));
  return { summary: { total: failures.length, passed: 0, failed: failures.length, skipped: 0 }, items, failures };
}

// the json of a dependency audit -> one row per package with a known vulnerability (pip-audit lists the clean ones
// too), and each advisory. Reads `npm audit --json`, `pip-audit -f json` and `composer audit --format=json`.
// Never throws; a shape it does not know is an empty detail with no summary.
export function parseAudit(report) {
  const items = [];
  const failures = [];
  const bad = (name) => items.push({ name: clean(name, MAX_NAME), status: 'failed', passed: 0, failed: 1, skipped: 0 });
  const say = (name, message) => failures.push({ name: clean(name, MAX_NAME), message: clean(message, MAX_MESSAGE) });
  let total = null;

  if (isObject(report?.vulnerabilities)) {
    // npm: { vulnerabilities: { <package>: { severity, range, via: [advisory | package name], fixAvailable } }, metadata }
    for (const [name, v] of Object.entries(report.vulnerabilities)) {
      if (!isObject(v)) continue;
      const own = list(v.via).filter(isObject).map((via) => via.title).filter(Boolean);
      const through = list(v.via).filter((via) => typeof via === 'string');
      bad(`${name} ${v.range ?? ''}`);
      say(name, `${v.severity ?? 'unknown'}: ${own.join('; ') || `through ${through.join(', ') || 'another package'}`}${v.fixAvailable ? ' (a fix is available)' : ''}`);
    }
    total = count(report.metadata?.dependencies?.total) || items.length;
  } else if (Array.isArray(report?.dependencies)) {
    // pip-audit: { dependencies: [{ name, version, vulns: [{ id, aliases, fix_versions }] }] }
    for (const dep of report.dependencies.filter(isObject)) {
      const name = `${dep.name ?? '?'} ${dep.version ?? ''}`;
      const vulns = list(dep.vulns).filter(isObject);
      if (!vulns.length) items.push({ name: clean(name, MAX_NAME), status: 'passed', passed: 1, failed: 0, skipped: 0 });
      else bad(name);
      for (const v of vulns) {
        const fixes = list(v.fix_versions).join(', ');
        say(name, `${[v.id, ...list(v.aliases)].filter(Boolean).join(', ')}: ${fixes ? `fixed in ${fixes}` : 'no fixed version yet'}`);
      }
    }
    total = items.length;
  } else if (report && 'advisories' in Object(report)) {
    // composer: { advisories: { <package>: [{ advisoryId, cve, title, severity }] } }, and [] when there are none
    for (const [name, found] of Object.entries(isObject(report.advisories) ? report.advisories : {})) {
      const advisories = (Array.isArray(found) ? found : Object.values(isObject(found) ? found : {})).filter(isObject);
      if (!advisories.length) continue;
      bad(name);
      for (const a of advisories) say(name, `${a.severity ? `${a.severity}: ` : ''}${[a.cve, a.advisoryId].filter(Boolean)[0] ?? 'advisory'}: ${a.title ?? ''}`);
    }
    total = items.length;
  }

  if (total === null) return { summary: null, items: [], failures: [] };
  const failed = items.filter((item) => item.status === 'failed').length;
  return { summary: { total, passed: Math.max(0, total - failed), failed, skipped: 0 }, items, failures };
}

// the steps of a job that has no test report of its own (a build, a lint, terraform), as the workflow knows them:
// [[name, outcome], ...] with GitHub's step outcomes (success, failure, cancelled, skipped) -> one row per step.
// A step that did not run is skipped; anything that is not a success or a skip counts as failed.
export function parseSteps(steps) {
  const items = [];
  const failures = [];
  for (const step of list(steps)) {
    const [rawName, rawOutcome] = Array.isArray(step) ? step : [step?.name, step?.outcome];
    const name = clean(rawName, MAX_NAME);
    if (!name) continue;
    const outcome = String(rawOutcome ?? '');
    const status = outcome === 'success' ? 'passed' : outcome === 'skipped' || outcome === '' ? 'skipped' : 'failed';
    items.push({ name, status, passed: status === 'passed' ? 1 : 0, failed: status === 'failed' ? 1 : 0, skipped: status === 'skipped' ? 1 : 0 });
    if (status === 'failed') failures.push({ name, message: outcome === 'cancelled' ? 'This step was cancelled or ran out of time.' : 'This step failed. Its output is in the job log.' });
  }
  const summary = { total: items.length, passed: 0, failed: 0, skipped: 0 };
  for (const item of items) summary[item.status] += 1;
  return { summary, items, failures };
}

// ---- details: what a check tested, as its jobs leave it behind for the report ----

const cleanSummary = (s) => (isObject(s)
  ? { total: count(s.total), passed: count(s.passed), failed: count(s.failed), skipped: count(s.skipped) }
  : null);

// a detail somebody else wrote (a ready json, a downloaded artifact): the known fields only, cut and capped
function cleanDetail(raw) {
  const detail = isObject(raw) ? raw : {};
  const items = list(detail.items).filter(isObject).map((item) => {
    const row = { name: clean(item.name, MAX_NAME), status: clean(item.status ?? 'passed', 20) };
    for (const key of ['passed', 'failed', 'skipped']) if (Number.isFinite(item[key])) row[key] = count(item[key]);
    return row;
  });
  const failures = list(detail.failures).filter(isObject)
    .map((failure) => ({ name: clean(failure.name, MAX_NAME), message: clean(failure.message, MAX_MESSAGE) }));
  return mergeDetails([{ summary: detail.summary, items, failures, truncated: detail.truncated }]);
}

// several details of one check (junit files, shards) as one, capped; `truncated` says something was cut
export function mergeDetails(details) {
  let summary = null;
  let items = [];
  let failures = [];
  let truncated = false;
  for (const detail of list(details).filter(isObject)) {
    const part = cleanSummary(detail.summary);
    if (part) {
      summary ??= { total: 0, passed: 0, failed: 0, skipped: 0 };
      for (const key of Object.keys(summary)) summary[key] += part[key];
    }
    items = items.concat(list(detail.items));
    failures = failures.concat(list(detail.failures));
    truncated ||= detail.truncated === true;
  }
  truncated ||= items.length > MAX_ITEMS || failures.length > MAX_FAILURES;
  return { summary, items: items.slice(0, MAX_ITEMS), failures: failures.slice(0, MAX_FAILURES), truncated };
}

// ---- the api check: is every endpoint of develop still there, unchanged ----

// an endpoint as the report carries it; inputs and outputs stay behind
const slim = (e) => ({ key: e.key, method: e.method, path: e.path, group: e.group });

// the endpoints of an inventory by key ("<METHOD> <path>"). an entry with neither key nor method and path is left out
function endpointsOf(inventory) {
  const byKey = new Map();
  for (const raw of list(inventory?.endpoints).filter(isObject)) {
    const method = clean(raw.method, 20).toUpperCase();
    const path = clean(raw.path, MAX_NAME);
    const key = clean(raw.key, MAX_NAME) || (method && path ? `${method} ${path}` : '');
    if (key) byKey.set(key, { key, method, path, group: clean(raw.group, 100), inputs: raw.inputs, outputs: raw.outputs });
  }
  return byKey;
}

// inputs or outputs by name: { name, type?, required? }, or a bare string for a name alone
function fieldsOf(fields) {
  const byName = new Map();
  for (const raw of fields) {
    const field = typeof raw === 'string' ? { name: raw } : raw;
    if (isObject(field) && typeof field.name === 'string' && field.name) byName.set(field.name, field);
  }
  return byName;
}

// the type of a field as text, '' when it names none; a type that is not a word is compared as it is written
const typeOf = ({ type }) => (typeof type === 'string' ? type : type === undefined || type === null ? '' : JSON.stringify(type));

// " (integer -> string)" when both sides name a type and the two differ, else nothing
function retyped(was, now) {
  const [before, after] = [typeOf(was), typeOf(now)];
  return before && after && before !== after ? ` (${before} -> ${after})` : '';
}

// what a caller of the base endpoint would trip over on the head one (design §8.3). inputs and outputs are each
// compared only when both sides list them: an express or laravel inventory has routes and nothing else
function changesOf(base, head) {
  const what = [];
  if (Array.isArray(base.inputs) && Array.isArray(head.inputs)) {
    const before = fieldsOf(base.inputs);
    const after = fieldsOf(head.inputs);
    for (const [name, was] of before) {
      const now = after.get(name);
      if (!now) what.push(`input removed: ${name}`);
      else {
        if (retyped(was, now)) what.push(`input type changed: ${name}${retyped(was, now)}`);
        if (now.required === true && was.required !== true) what.push(`input now required: ${name}`);
      }
    }
    for (const [name, now] of after) if (!before.has(name) && now.required === true) what.push(`new required input: ${name}`);
  }
  if (Array.isArray(base.outputs) && Array.isArray(head.outputs)) {
    const after = fieldsOf(head.outputs);
    for (const [name, was] of fieldsOf(base.outputs)) {
      const now = after.get(name);
      if (!now) what.push(`output field removed: ${name}`);
      else if (retyped(was, now)) what.push(`output field type changed: ${name}${retyped(was, now)}`);
    }
  }
  return what;
}

export function diffInventories(base, head) {
  const before = endpointsOf(base);
  const after = endpointsOf(head);
  const changed = [];
  for (const [key, was] of before) {
    const what = after.has(key) ? changesOf(was, after.get(key)) : [];
    if (what.length) changed.push({ key, what });
  }
  return {
    added: [...after.values()].filter((e) => !before.has(e.key)).map(slim),
    removed: [...before.values()].filter((e) => !after.has(e.key)).map(slim),
    changed,
  };
}

const WEIGHT = { off: 0, report: 1, required: 2 };

// which removed or changed endpoints block. `policy` is the plan's api block: an endpoint's state is its override
// or the default, and an approval lifts a required one for this pull request. A changed endpoint is held to the
// weaker of its state and `policy.changes`, so a repo can block on removals and only report changes
export function judgeApi(diff, policy) {
  const overrides = isObject(policy?.overrides) ? policy.overrides : {};
  const approvals = new Set(list(policy?.approved));
  const verdict = { blocking: [], reported: [], ignored: [], approved: [] };
  const removed = new Set(list(diff?.removed).map((e) => e?.key));
  for (const { key } of [...list(diff?.removed), ...list(diff?.changed)]) {
    // a state nobody can read is required: the gate does not guess
    let state = isState(overrides[key]) ? overrides[key] : isState(policy?.default) ? policy.default : 'required';
    if (!removed.has(key) && isState(policy?.changes) && WEIGHT[policy.changes] < WEIGHT[state]) state = policy.changes;
    if (state === 'off') verdict.ignored.push(key);
    else if (state === 'report') verdict.reported.push(key);
    else if (approvals.has(key)) verdict.approved.push(key);
    else verdict.blocking.push(key);
  }
  return verdict;
}

// what the api job leaves behind: the detail of the api-exists check (one row per endpoint) and the report's api block
function apiFiles(base, head, policy) {
  const diff = diffInventories(base, head);
  const verdict = judgeApi(diff, policy);
  const endpoints = [...endpointsOf(head).values()];
  const added = new Set(diff.added.map((e) => e.key));
  const changed = new Map(diff.changed.map((c) => [c.key, c.what]));
  const say = (key) => (changed.has(key) ? `changed: ${changed.get(key).join('; ')}` : 'removed');
  const items = [
    ...endpoints.map((e) => ({ name: e.key, status: added.has(e.key) ? 'added' : changed.has(e.key) ? 'changed' : 'present' })),
    ...diff.removed.map((e) => ({ name: e.key, status: 'removed' })),
  ];
  const failures = [
    ...verdict.blocking.map((key) => ({ name: key, message: clean(say(key), MAX_MESSAGE) })),
    ...verdict.reported.map((key) => ({ name: key, message: clean(`${say(key)} (report only, does not block)`, MAX_MESSAGE) })),
  ];
  // an endpoint whose state is off was not checked; an approved one passed
  const summary = {
    total: items.length, passed: items.length - failures.length - verdict.ignored.length,
    failed: failures.length, skipped: verdict.ignored.length,
  };
  return {
    diff, verdict, say,
    detail: { kit: KIT, check: 'api-exists', shard: null, ...mergeDetails([{ summary, items, failures }]) },
    api: { stack: clean(head?.stack, 40), total: endpoints.length, ...diff, inventory: endpoints.map(slim) },
  };
}

// ---- the gate ----

// toJSON(needs) -> the result of each job by its workflow id
function jobResults(needs) {
  const results = new Map();
  for (const [id, job] of Object.entries(isObject(needs) ? needs : {})) results.set(id, typeof job === 'string' ? job : job?.result);
  return results;
}

export function checkResult(jobResults, state) {
  if (state === 'off') return 'off';
  const results = list(jobResults);
  // github gives success, failure, cancelled or skipped. anything else, or nothing at all, is not a pass
  if (results.some((r) => r !== 'success' && r !== 'skipped' && r !== 'cancelled')) return 'failed';
  if (results.includes('cancelled')) return 'cancelled';
  if (results.every((r) => r === 'skipped')) return 'skipped';
  return 'passed';
}

// one check against the job results: its state, its result, and its jobs. the gate and the report both judge
// with this, so they cannot disagree
function judgeCheck(check, states, results) {
  const state = stateOf(check, states);
  const jobs = list(check.jobs).filter((id) => typeof id === 'string').map((id) => ({ id, result: results.get(id) }));
  // a check with no jobs can never be shown to pass
  const result = jobs.length || state === 'off' ? checkResult(jobs.map((job) => job.result), state) : 'failed';
  return { state, result, jobs };
}

// the `ci ok` rule (design §8.2). plan, and changes where the repo has one, must have succeeded; a required check
// must not have failed or been cancelled; a job that belongs to no check must have passed or been skipped
export function gate({ needs, states, catalog }) {
  const results = jobResults(needs);
  const rows = [];
  const failed = [];
  const known = new Set(['plan', 'changes']);

  for (const id of ['plan', 'changes']) {
    if (id === 'changes' && !results.has(id)) continue;
    const result = results.get(id);
    rows.push([result === 'success', id, result === 'success' ? 'success' : `${result ?? 'not in needs'} (must succeed)`]);
  }
  for (const check of checksOf(catalog)) {
    const { state, result, jobs } = judgeCheck(check, states, results);
    for (const job of jobs) known.add(job.id);
    const bad = result === 'failed' || result === 'cancelled';
    const blocks = bad && state === 'required';
    if (blocks) failed.push(check.id);
    const culprits = jobs.filter((job) => job.result !== 'success' && job.result !== 'skipped')
      .map((job) => `${job.id}: ${job.result ?? 'not in needs'}`).join(', ');
    const why = bad ? `${blocks ? '' : ', does not block'} (${culprits || 'no jobs in checks.json'})` : '';
    rows.push([!blocks, check.id, state === 'off' ? 'off' : `${state.padEnd(8)}  ${result}${why}`]);
  }
  for (const [id, result] of results) {
    if (known.has(id)) continue;
    const good = result === 'success' || result === 'skipped';
    rows.push([good, id, good ? result : `${result ?? 'no result'} (a job of no check must pass)`]);
  }

  const width = Math.max(...rows.map(([, id]) => id.length));
  return {
    ok: rows.every(([good]) => good),
    lines: rows.map(([good, id, text]) => `${good ? 'ok  ' : 'FAIL'}  ${id.padEnd(width)}  ${text}`),
    failed,
  };
}

// ---- the report ----

const stamp = (v) => (typeof v === 'string' && Number.isFinite(Date.parse(v)) ? Date.parse(v) : null);
const iso = (ms) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z');
const str = (v) => (typeof v === 'string' ? v : null);

// "proxalabs/proxa-forge" -> "proxa-forge": the name the portal checks against the token
const repoOf = (env, fallback) => String(env?.GITHUB_REPOSITORY ?? '').split('/')[1] || fallback || '';

const NOREPLY = /@(?:[a-z0-9-]+\.)*noreply\.github\.com$/;

// who wrote the commits: one row per github login, or per email or name when github knows no account for a commit
function authorsOf(commits) {
  const authors = new Map();
  for (const c of list(commits).filter(isObject)) {
    const login = str(c.author?.login);
    const name = clean(c.commit?.author?.name, 200) || null;
    let email = clean(c.commit?.author?.email, 320).toLowerCase() || null;
    // github's stand-in address reaches nobody: noreply.github.com itself or a name under it, and no other host
    if (email && NOREPLY.test(email)) email = null;
    const key = login ? `login ${login}` : email ? `email ${email}` : name ? `name ${name}` : null;
    if (!key) continue;
    if (!authors.has(key)) authors.set(key, { login, name: null, email: null, commits: 0 });
    const author = authors.get(key);
    author.name ??= name;
    author.email ??= email;
    author.commits += 1;
  }
  return [...authors.values()];
}

// the display-name prefix of each job of a check: job_names[i] where the catalog gives one, else the job id
const prefixesOf = (check) => list(check.jobs).filter((id) => typeof id === 'string')
  .map((id, i) => (typeof list(check.job_names)[i] === 'string' && check.job_names[i] ? check.job_names[i] : id));

// the jobs github lists, by the prefix their display name starts with. where two prefixes fit ("build" and
// "build image") the longer one takes the job
function jobsByPrefix(prefixes, jobs) {
  const byPrefix = new Map(prefixes.filter(Boolean).map((prefix) => [prefix, []]));
  for (const job of jobs) {
    let best = null;
    for (const prefix of byPrefix.keys()) {
      if (String(job.name ?? '').startsWith(prefix) && (best === null || prefix.length > best.length)) best = prefix;
    }
    if (best !== null) byPrefix.get(best).push(job);
  }
  return byPrefix;
}

function reasonOf(result, jobs) {
  if (result === 'skipped') return 'Its jobs did not run: the change does not touch what it tests, or a job it waits for did not pass.';
  if (result !== 'failed') return null;
  if (!jobs.length) return 'It has no jobs in checks.json.';
  const missing = jobs.filter((job) => job.result === undefined).map((job) => job.id);
  return missing.length ? `Not in the needs of the job that reports: ${missing.join(', ')}.` : null;
}

// one check in the report. its result comes from `needs`, as in the gate; the jobs github lists (`byPrefix`) only
// add the display name, the link and how long they ran
function checkRow(check, states, results, byPrefix, details) {
  const { state, result, jobs } = judgeCheck(check, states, results);
  const prefixes = prefixesOf(check);
  let ran = null;
  const rows = jobs.map((job, i) => {
    const found = byPrefix.get(prefixes[i]) ?? [];
    for (const one of found) {
      const [from, to] = [stamp(one.started_at), stamp(one.completed_at)];
      if (one.conclusion !== 'skipped' && from !== null && to !== null && to >= from) ran = (ran ?? 0) + (to - from);
    }
    // several jobs under one id are the legs of a matrix: one row, linked to the leg to look at
    const link = found.find((one) => one.conclusion !== 'success' && one.conclusion !== 'skipped') ?? found[0];
    return { name: clean(found.length === 1 ? found[0].name : prefixes[i], 200), result: job.result ?? 'missing', url: str(link?.html_url) };
  });
  return {
    id: check.id, state, result, reason: reasonOf(result, jobs), duration_s: ran === null ? null : Math.round(ran / 1000), jobs: rows,
    ...mergeDetails(list(details).filter((detail) => isObject(detail) && detail.check === check.id)),
  };
}

// the payload of design §5.2. `jobs` is the GitHub API's list of the run's jobs and may be empty; `details` are
// the ci-detail files; `apiBlock` is ci-api.json or nothing
export function buildReport({ catalog, states, needs, jobs, details, apiBlock, event, commits, env, kitSha256, source, now = new Date() }) {
  const results = jobResults(needs);
  const checks = checksOf(catalog);
  const listed = list(jobs).filter(isObject);
  const byPrefix = jobsByPrefix(checks.flatMap(prefixesOf), listed);
  const pr = isObject(event?.pull_request) ? event.pull_request : {};
  const runId = Number(env?.GITHUB_RUN_ID);
  const starts = listed.map((job) => stamp(job.started_at)).filter((t) => t !== null);

  return {
    kit: KIT, repo: repoOf(env, catalog?.repo), kit_sha256: kitSha256, selection_source: source === 'portal' ? 'portal' : 'defaults',
    run: {
      id: Number.isFinite(runId) ? runId : null, attempt: Number(env?.GITHUB_RUN_ATTEMPT) || 1,
      url: `${env?.GITHUB_SERVER_URL || 'https://github.com'}/${env?.GITHUB_REPOSITORY}/actions/runs/${env?.GITHUB_RUN_ID}`,
      started_at: starts.length ? iso(Math.min(...starts)) : null, finished_at: iso(now),
    },
    pr: {
      number: pr.number ?? null, title: clean(pr.title, 300), url: str(pr.html_url), branch: str(pr.head?.ref), base: str(pr.base?.ref),
      head_sha: str(pr.head?.sha), opened_by: { login: str(pr.user?.login) }, authors: authorsOf(commits),
    },
    // the same rule the `ci ok` job applies
    result: gate({ needs, states, catalog }).ok ? 'passed' : 'failed',
    checks: checks.map((check) => checkRow(check, states, results, byPrefix, details)),
    api: isObject(apiBlock) ? apiBlock : null,
  };
}

// past the portal's body limit the whole report would be lost, so the longest lists of what was tested are halved
// until it fits; the job link has the rest
function fitBody(payload) {
  while (Buffer.byteLength(JSON.stringify(payload)) > MAX_BODY) {
    const longest = payload.checks.reduce((a, b) => (b.items.length > (a?.items.length ?? 0) ? b : a), undefined);
    if (!longest || longest.items.length < 2) break;
    longest.items = longest.items.slice(0, Math.floor(longest.items.length / 2));
    longest.truncated = true;
  }
  return payload;
}

// who approved, from the reviews in the order github gives them: each reviewer's last word counts, and a comment
// is not a word on approval
function approvedBy(reviews) {
  const last = new Map();
  for (const review of list(reviews).filter(isObject)) {
    const login = str(review.user?.login);
    if (login && ['APPROVED', 'CHANGES_REQUESTED', 'DISMISSED'].includes(review.state)) last.set(login, review.state);
  }
  return [...last].filter(([, state]) => state === 'APPROVED').map(([login]) => login);
}

// ---- the commands ----

const here = (name) => fileURLToPath(new URL(name, import.meta.url));
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const parse = (json) => {
  try {
    return JSON.parse(json);
  } catch {
    return undefined;
  }
};

// the catalog is the checks.json next to this file
function readCatalog() {
  const catalog = readJson(here('./checks.json'));
  if (!checksOf(catalog).length) throw new Error('checks.json lists no checks');
  return catalog;
}

// the pull_request event this run is for; null when it is not one
function readEvent(env) {
  const event = env.GITHUB_EVENT_PATH ? parse(readFileSync(env.GITHUB_EVENT_PATH, 'utf8')) : null;
  return Number.isInteger(event?.pull_request?.number) ? event : null;
}

// --name value [value...]; a glob the shell already expanded arrives as several values
function parseArgs(argv) {
  const args = {};
  let name = null;
  for (const arg of argv) {
    if (arg.startsWith('--')) args[(name = arg.slice(2))] ??= [];
    else if (name) args[name].push(arg);
  }
  return args;
}

const timeoutOf = (env) => (Number(env.CI_PORTAL_TIMEOUT_MS) > 0 ? Number(env.CI_PORTAL_TIMEOUT_MS) : 10000);
const retryPauseOf = (env) => (Number(env.CI_PORTAL_RETRY_MS) >= 0 && env.CI_PORTAL_RETRY_MS !== '' && env.CI_PORTAL_RETRY_MS !== undefined ? Number(env.CI_PORTAL_RETRY_MS) : 3000);
// why a call out failed, in a few words
function whyNot(e) {
  if (e?.name === 'TimeoutError') return 'no answer in time';
  return e?.cause?.code ? `${e.message} (${e.cause.code})` : e?.message ?? String(e);
}

// github's signed token for this run, made out to the portal. the job needs `id-token: write`
async function idToken(env, audience) {
  const res = await fetch(`${env.ACTIONS_ID_TOKEN_REQUEST_URL}&audience=${encodeURIComponent(audience)}`, {
    headers: { authorization: `Bearer ${env.ACTIONS_ID_TOKEN_REQUEST_TOKEN}` }, signal: AbortSignal.timeout(timeoutOf(env)),
  });
  if (!res.ok) throw new Error(`github answered ${res.status} to the id token request`);
  const token = (await res.json())?.value;
  if (typeof token !== 'string' || !token) throw new Error('github sent no id token');
  return token;
}

// POST <portal>/tests/ingest/v1/<name> with the id token; resolves to the answer's text. one try and one retry,
// each under the timeout. a 4xx is final: the portal read the call and said no. the body goes gzipped: a report
// is mostly test names and failure text, which shrinks to a tenth
async function postPortal(env, name, body) {
  if (!env.ACTIONS_ID_TOKEN_REQUEST_URL || !env.ACTIONS_ID_TOKEN_REQUEST_TOKEN) {
    throw new Error('there is no id token to ask for (the job needs id-token: write)');
  }
  const portal = (env.CI_PORTAL_URL || PORTAL).replace(/\/+$/, '');
  const sent = gzipSync(JSON.stringify(body));
  let token;
  let failure;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      // a moment before the second try: a portal that is restarting or fetching github's keys is back in seconds
      if (attempt) await new Promise((done) => { setTimeout(done, retryPauseOf(env)); });
      token ??= await idToken(env, `${portal}/tests`);
      const res = await fetch(`${portal}/tests/ingest/v1/${name}`, {
        method: 'POST',
        headers: {
          authorization: `Bearer ${token}`, 'content-type': 'application/json', 'content-encoding': 'gzip', 'user-agent': 'proxa-ci-kit',
        },
        body: sent,
        // a redirect is not an answer, and the token goes nowhere else
        redirect: 'error', signal: AbortSignal.timeout(timeoutOf(env)),
      });
      const answer = await res.text();
      if (res.ok) return answer;
      failure = `the portal answered ${res.status}`;
      if (res.status < 500) break;
    } catch (e) {
      failure = whyNot(e);
    }
  }
  throw new Error(failure);
}

// every page of a list of this repo from the GitHub API, 100 a page. `rows` takes the list out of a page
async function githubList(env, path, rows = (page) => page) {
  if (!env.GITHUB_TOKEN || !env.GITHUB_REPOSITORY) throw new Error('GITHUB_TOKEN or GITHUB_REPOSITORY is not set');
  const api = (env.GITHUB_API_URL || GITHUB_API).replace(/\/+$/, '');
  const all = [];
  // 20 pages is far past any pull request; the cap is against a list that never ends
  for (let page = 1; page <= 20; page++) {
    const res = await fetch(`${api}/repos/${env.GITHUB_REPOSITORY}${path}?per_page=100&page=${page}`, {
      headers: {
        authorization: `Bearer ${env.GITHUB_TOKEN}`, accept: 'application/vnd.github+json',
        'x-github-api-version': '2022-11-28', 'user-agent': 'proxa-ci-kit',
      },
      signal: AbortSignal.timeout(timeoutOf(env)),
    });
    if (!res.ok) throw new Error(`github answered ${res.status}`);
    const got = list(rows(await res.json()));
    all.push(...got);
    if (got.length < 100) break;
  }
  return all;
}

// job outputs as name=value lines, json on one line. printed as well: the log then shows what was chosen, and a dry
// run on a laptop has no GITHUB_OUTPUT
function setOutputs(env, values) {
  const lines = Object.entries(values).map(([name, value]) => `${name}=${typeof value === 'string' ? value : JSON.stringify(value)}`).join('\n');
  console.log(lines);
  try {
    if (env.GITHUB_OUTPUT) appendFileSync(env.GITHUB_OUTPUT, `${lines}\n`);
  } catch (e) {
    console.error(`plan: could not write GITHUB_OUTPUT (${e.message})`);
  }
}

async function runPlan(env) {
  // what the workflow gets when even the catalog cannot be read: nothing switched off, and the gate will say why
  let chosen = { source: 'defaults', checks: {}, api: { default: 'required', overrides: {}, approved: [] } };
  let catalog = null;
  let why = '';
  try {
    catalog = readCatalog();
    chosen = planDefaults(catalog);
    const pr = readEvent(env)?.pull_request;
    if (!pr) throw new Error('this run is not for a pull request');
    const answer = parse(await postPortal(env, 'plan', {
      kit: KIT, repo: repoOf(env, catalog.repo), pr: pr.number, sha: pr.head?.sha ?? null, run_id: Number(env.GITHUB_RUN_ID) || null,
      kit_sha256: ownSha256(),
      // the catalog without the workflow's own wiring (jobs, job_names)
      checks: checksOf(catalog).map((c) => ({
        id: c.id, title: String(c.title ?? c.id), group: String(c.group ?? ''), what: String(c.what ?? ''),
        default: defaultOf(c), locked: c.locked === true,
      })),
    }));
    if (!isObject(answer) || !isObject(answer.checks)) throw new Error('the portal did not answer with a selection');
    chosen = normalizePlan(catalog, answer);
  } catch (e) {
    why = e.message;
  }

  console.log(chosen.source === 'portal' ? 'plan: the Tests portal chose what runs' : `plan: the defaults of checks.json (${why})`);
  setOutputs(env, { states: chosen.checks, api: chosen.api, source: chosen.source });
  try {
    if (env.GITHUB_STEP_SUMMARY) {
      const rows = checksOf(catalog).map((c) => `| ${String(c.title ?? c.id).replaceAll('|', '\\|')} | ${STATE_WORDS[chosen.checks[c.id]]} |`);
      const from = chosen.source === 'portal' ? 'Chosen in the Tests portal.'
        : `The Tests portal gave no selection (${why}), so these are the defaults of checks.json.`;
      appendFileSync(env.GITHUB_STEP_SUMMARY, `### What this run tests\n\n${from}\n\n| Check | State |\n|---|---|\n${rows.join('\n')}\n`);
    }
  } catch (e) {
    console.error(`plan: could not write the summary (${e.message})`);
  }
  return 0;
}

const isFile = (path) => {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
};

// a small glob, because node 20 has no fs.globSync: * and ? inside a name, ** for any depth, nothing else.
// folders named node_modules or .git are not walked
function glob(pattern) {
  const parts = pattern.split('/');
  const wild = parts.findIndex((part) => /[*?]/.test(part));
  if (wild === -1) return isFile(pattern) ? [pattern] : [];
  const fixed = parts.slice(0, wild).join('/');
  const rest = parts.slice(wild).join('/');
  // the pattern is an argument of the workflow's own step, every regex letter in it is escaped, and it is matched
  // against file names only
  // nosemgrep: javascript.lang.security.audit.detect-non-literal-regexp.detect-non-literal-regexp
  const shape = new RegExp(`^${rest.replace(/\*\*\/|\*\*|\*|\?|[.+^${}()|[\]\\]/g,
    (m) => ({ '**/': '(?:.*/)?', '**': '.*', '*': '[^/]*', '?': '[^/]' })[m] ?? `\\${m}`)}$`);
  const depth = rest.includes('**') ? 16 : rest.split('/').length - 1;
  const prefix = fixed ? `${fixed}/` : pattern.startsWith('/') ? '/' : '';
  const found = [];
  const walk = (dir, under, level) => {
    let entries = [];
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const path = under ? `${under}/${entry.name}` : entry.name;
      if (!entry.isDirectory()) {
        if (shape.test(path)) found.push(prefix + path);
      } else if (level < depth && entry.name !== 'node_modules' && entry.name !== '.git') {
        walk(join(dir, entry.name), path, level + 1);
      }
    }
  };
  walk(resolve(prefix || '.'), '', 0);
  return found.sort();
}

function runDetail(env, args) {
  const check = args.check?.[0];
  const shard = args.shard?.[0];
  const name = /^[\w.-]+$/;
  const READERS = { json: cleanDetail, sarif: parseSarif, audit: parseAudit };
  const given = ['junit', 'steps', ...Object.keys(READERS)].filter((kind) => args[kind]?.length);
  if (!check || !name.test(check) || (args.shard && !name.test(shard ?? '')) || given.length !== 1) {
    console.error('usage: kit.mjs detail --check <id> [--shard <n>] (--junit <glob> | --json <file> | --sarif <file> | --audit <file> | --steps <json>)');
    return 2;
  }
  // a file that cannot be read is left out and said so: the detail is for show, it must not fail a job
  const parts = [];
  if (args.junit?.length) {
    const files = [...new Set(args.junit.flatMap(glob))];
    for (const file of files) {
      try {
        parts.push(parseJunit(readFileSync(file, 'utf8'), { root: process.cwd() }));
      } catch (e) {
        console.log(`detail: left out ${file} (${e.message})`);
      }
    }
    console.log(`detail: ${files.length} junit file(s) for ${check}`);
  } else if (args.steps?.length) {
    // the json itself, not a file: the workflow writes it from its steps' outcomes
    const steps = parse(args.steps.join(' '));
    if (Array.isArray(steps)) parts.push(parseSteps(steps));
    else console.log('detail: left out --steps (not a json list)');
  } else {
    // a ready detail, a scanner's sarif or an audit's json: one file, read by its own reader
    const [kind] = given;
    try {
      parts.push(READERS[kind](readJson(args[kind][0])));
    } catch (e) {
      console.log(`detail: left out ${args[kind][0]} (${e.message})`);
    }
  }
  const file = `ci-detail-${check}${shard ? `-${shard}` : ''}.json`;
  writeFileSync(file, JSON.stringify({ kit: KIT, check, shard: shard ?? null, ...mergeDetails(parts) }));
  console.log(`detail: wrote ${file}`);
  return 0;
}

function runApiDiff(env, args) {
  if (!args.base?.length || !args.head?.length) {
    console.error('usage: kit.mjs api-diff --base <file> --head <file>');
    return 2;
  }
  const [base, head] = [readJson(args.base[0]), readJson(args.head[0])];
  for (const [file, inventory] of [[args.base[0], base], [args.head[0], head]]) {
    if (!Array.isArray(inventory?.endpoints)) throw new Error(`${file} is not an inventory: it has no endpoints list`);
  }
  let policy = parse(env.CI_API ?? '');
  if (!isObject(policy)) {
    // the plan's answer did not get here: fall back as plan itself does, to the default of api-exists
    console.log('api-diff: CI_API is not readable, using the default of api-exists in checks.json');
    try {
      policy = planDefaults(readCatalog()).api;
    } catch {
      policy = { default: 'required', overrides: {}, approved: [] };
    }
  }

  const { diff, verdict, say, detail, api } = apiFiles(base, head, policy);
  writeFileSync('ci-detail-api-exists.json', JSON.stringify(detail));
  writeFileSync('ci-api.json', JSON.stringify(api));
  console.log(`api: ${api.total} endpoints, ${diff.added.length} added, ${diff.removed.length} removed, ${diff.changed.length} changed`);
  for (const key of verdict.blocking) console.log(`BLOCKS  ${key}  ${say(key)}`);
  for (const key of verdict.reported) console.log(`report  ${key}  ${say(key)} (report only, does not block)`);
  for (const key of verdict.approved) console.log(`ok      ${key}  ${say(key)}, approved for this pull request`);
  for (const key of verdict.ignored) console.log(`off     ${key}  ${say(key)}, not checked`);
  if (!verdict.blocking.length) return 0;
  console.log(`${verdict.blocking.length} endpoint(s) of develop are gone or changed. Put them back, or ask a super admin to approve`
    + ' the change for this pull request in the Tests portal.');
  return 1;
}

function runGate(env) {
  const catalog = readCatalog();
  const needs = parse(env.NEEDS ?? '');
  const states = parse(env.CI_STATES ?? '');
  if (!isObject(needs)) throw new Error('NEEDS is missing or not a JSON object');
  const verdict = gate({ needs, states, catalog });
  for (const line of verdict.lines) console.log(line);
  // without the plan's states nobody knows what was selected: that is not a pass, whatever the jobs say
  const selected = isObject(states);
  if (!selected) console.log('FAIL  CI_STATES is missing or not a JSON object');
  console.log(verdict.ok && selected ? 'ci ok' : 'ci not ok');
  return verdict.ok && selected ? 0 : 1;
}

// every ci-detail-*.json and the ci-api.json under a folder, whichever way the artifacts were unpacked
function readDetails(dir) {
  const details = [];
  let apiBlock = null;
  const walk = (folder, level) => {
    let entries = [];
    try {
      entries = readdirSync(folder, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries.sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const path = join(folder, entry.name);
      const isDetail = /^ci-detail-.*\.json$/.test(entry.name);
      if (entry.isDirectory()) {
        if (level < 4) walk(path, level + 1);
      } else if (isDetail || entry.name === 'ci-api.json') {
        let data;
        try {
          data = readJson(path);
        } catch {
          // falls through to "left out"
        }
        if (isDetail && typeof data?.check === 'string') details.push({ check: data.check, ...cleanDetail(data) });
        else if (!isDetail && isObject(data)) apiBlock ??= data;
        else console.log(`report: left out ${path} (not what the kit writes)`);
      }
    }
  };
  walk(dir, 0);
  return { details, apiBlock };
}

async function runReport(env) {
  const catalog = readCatalog();
  const needs = parse(env.NEEDS ?? '');
  if (!isObject(needs)) throw new Error('NEEDS is missing or not a JSON object');
  const event = readEvent(env);
  if (!event) throw new Error('this run is not for a pull request');
  let states = parse(env.CI_STATES ?? '');
  let source = env.CI_SOURCE;
  if (!isObject(states)) {
    console.log('report: CI_STATES is not readable, showing the defaults of checks.json');
    ({ checks: states, source } = planDefaults(catalog));
  }
  const { details, apiBlock } = readDetails('ci-details');
  const ids = checksOf(catalog).map((check) => check.id);
  for (const { check } of details) {
    if (!ids.includes(check)) console.log(`report: left out the detail of ${check} (no such check in checks.json)`);
  }
  // best effort: what github does not tell is left out, and the report still goes
  const ask = async (what, path, rows) => {
    try {
      return await githubList(env, path, rows);
    } catch (e) {
      console.log(`report: no ${what} from github (${whyNot(e)})`);
      return [];
    }
  };
  const [commits, jobs] = await Promise.all([
    ask('commits', `/pulls/${event.pull_request.number}/commits`),
    ask('jobs', `/actions/runs/${env.GITHUB_RUN_ID}/attempts/${Number(env.GITHUB_RUN_ATTEMPT) || 1}/jobs`, (page) => page?.jobs),
  ]);

  const payload = fitBody(buildReport({ catalog, states, needs, jobs, details, apiBlock, event, commits, env, kitSha256: ownSha256(), source }));
  await postPortal(env, 'report', payload);
  console.log(`report: sent to the Tests portal (${payload.result}, ${payload.checks.length} checks)`);
  return 0;
}

async function runPrClosed(env) {
  const pr = readEvent(env)?.pull_request;
  if (!pr) throw new Error('this run is not for a pull request');
  let reviews = [];
  try {
    reviews = await githubList(env, `/pulls/${pr.number}/reviews`);
  } catch (e) {
    console.log(`pr-closed: no reviews from github (${whyNot(e)})`);
  }
  const merged = pr.merged === true;
  await postPortal(env, 'pr', {
    kit: KIT, repo: repoOf(env),
    pr: {
      number: pr.number, title: clean(pr.title, 300), merged, merged_by: merged ? str(pr.merged_by?.login) : null,
      merged_at: merged ? str(pr.merged_at) : null,
      // on a pull request closed without a merge, github's merge_commit_sha is only its test merge
      merge_sha: merged ? str(pr.merge_commit_sha) : null,
      approved_by: approvedBy(reviews), closed_at: str(pr.closed_at),
    },
  });
  console.log(`pr-closed: sent to the Tests portal (${merged ? 'merged' : 'closed'})`);
  return 0;
}

// the portal shows this per repo, so a copy that drifted is seen
const ownSha256 = () => createHash('sha256').update(readFileSync(fileURLToPath(import.meta.url))).digest('hex');

const COMMANDS = { plan: runPlan, detail: runDetail, 'api-diff': runApiDiff, gate: runGate, report: runReport, 'pr-closed': runPrClosed };
// these never fail the run: a portal that is down must not stop a merge
const NEVER_FAIL = ['plan', 'report', 'pr-closed'];

async function main(argv, env) {
  const [name, ...rest] = argv;
  if (!Object.hasOwn(COMMANDS, name ?? '')) {
    console.error('usage: kit.mjs <plan|detail|api-diff|gate|report|pr-closed>');
    return 2;
  }
  try {
    return await COMMANDS[name](env, parseArgs(rest));
  } catch (e) {
    console.error(`${name}: ${e?.message ?? e}`);
    // a gate that cannot judge says no; the others could not run at all
    return NEVER_FAIL.includes(name) ? 0 : name === 'gate' ? 1 : 2;
  }
}

// a command only when node was started with this file; the tests import it instead
const isEntryPoint = () => {
  try {
    return import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href;
  } catch {
    return false;
  }
};

if (isEntryPoint()) process.exitCode = await main(process.argv.slice(2), process.env);
