#!/usr/bin/env node
// Every address the Proxa Labs site answers, read from its code, as the json the kit's `api-diff` compares:
// { kit, stack, endpoints: [{ key, method, path, group }] }.
//
//   node .github/ci-kit/inventory.mjs               the repo this file is in
//   node .github/ci-kit/inventory.mjs --root base   another checkout of the repo (it needs its packages installed)
//
// Four groups, from three places. No build, no database, no network:
//   pages      the page files of the App Router (src/app/**/page.tsx): GET <route>
//   api        its route handlers (route.ts, with the methods each one exports), robots.txt and sitemap.xml
//   redirects  the fixed redirects of next.config.ts (the short links handed out at events are among them)
//   payload    what the CMS serves under /api: the endpoint table of the assembled Payload config, the same one
//              Payload matches a request against. Collections, globals, the form endpoints, what plugins add
//
// The two config files are imported the way Payload's own command line imports them (tsx), with made-up values.
// Nothing is connected to: putting the config together opens no database.
//
// Not listed, because the code does not say them: the pages, posts and redirects an editor makes in the CMS, the
// files under public/, and Next's image files (icon, opengraph-image).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

// what the configs read while they are put together; none of it is real
const ENV = {
  DATABASE_URL: 'postgres://inventory:x@127.0.0.1:9/inventory',
  PAYLOAD_SECRET: 'not-a-secret',
  PREVIEW_SECRET: 'not-a-secret',
};

const METHODS = ['GET', 'HEAD', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'];
const CODE = '(tsx|ts|jsx|js)';
const PAGE = new RegExp(`^page\\.${CODE}$`);
const ROUTE = new RegExp(`^route\\.${CODE}$`);
// the files Next turns into an address of their own: [the file, the address under its folder, only in the app folder itself]
const METADATA = [
  [/^robots\.(ts|js|txt)$/, 'robots.txt', true],
  [/^sitemap\.(ts|js|xml)$/, 'sitemap.xml', false],
  [/^manifest\.(ts|js|json|webmanifest)$/, 'manifest.webmanifest', true],
  [/^favicon\.ico$/, 'favicon.ico', true],
];

// ---- the App Router: the folders are the addresses ----

// ["(frontend)", "blog", "[slug]"] -> "/blog/:slug". A "(group)" and an "@slot" are not part of the address;
// "[...slug]" takes one part or more (":slug+"), "[[...slug]]" also none (":slug*")
function addressOf(segments) {
  const parts = [];
  for (const segment of segments) {
    if (/^\(.+\)$/.test(segment) || segment.startsWith('@')) continue;
    const rest = /^\[\[\.\.\.(.+)\]\]$/.exec(segment);
    const many = /^\[\.\.\.(.+)\]$/.exec(segment);
    const one = /^\[(.+)\]$/.exec(segment);
    parts.push(rest ? `:${rest[1]}*` : many ? `:${many[1]}+` : one ? `:${one[1]}` : segment);
  }
  return `/${parts.join('/')}`;
}

// the http methods a route handler exports: `export async function GET`, `export const POST =`, `export { PUT }`
function methodsOf(file) {
  // without comments, so that a handler somebody commented out is not counted
  const code = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const names = new Set();
  for (const [, name] of code.matchAll(/^\s*export\s+(?:async\s+)?(?:function\*?|const|let|var)\s+([A-Za-z_$][\w$]*)/gm)) names.add(name);
  for (const [, list] of code.matchAll(/^\s*export\s*\{([^}]*)\}/gm)) {
    for (const part of list.split(',')) names.add(part.trim().split(/\s+as\s+/).pop());
  }
  const methods = METHODS.filter((method) => names.has(method));
  // a handler this cannot read must not turn into an address that quietly went missing
  if (!methods.length) throw new Error(`${file} exports no http method the inventory can read`);
  return methods;
}

function walkApp(dir, segments, found) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      // a "_private" folder has no address, and "(.)photo" only shows another route in place
      if (entry.name.startsWith('_') || /^\(\.{1,3}\)/.test(entry.name)) continue;
      walkApp(join(dir, entry.name), [...segments, entry.name], found);
    } else if (PAGE.test(entry.name)) {
      found.push({ method: 'GET', path: addressOf(segments), group: 'pages' });
    } else if (ROUTE.test(entry.name)) {
      for (const method of methodsOf(join(dir, entry.name))) found.push({ method, path: addressOf(segments), group: 'api' });
    } else {
      const metadata = METADATA.find(([file, , rootOnly]) => file.test(entry.name) && (!rootOnly || !segments.length));
      if (metadata) found.push({ method: 'GET', path: addressOf([...segments, metadata[1]]), group: 'api' });
    }
  }
}

function appRoutes(root) {
  const app = ['src/app', 'app'].map((dir) => join(root, dir)).find((dir) => existsSync(dir));
  if (!app) throw new Error(`no app folder under ${root}`);
  for (const dir of ['src/pages', 'pages']) {
    if (existsSync(join(root, dir))) throw new Error(`${dir} exists: this inventory reads the App Router only and has to learn the Pages Router`);
  }
  const found = [];
  walkApp(app, [], found);
  return found;
}

// ---- the two config files ----

// a typescript file of the checkout, imported as Payload's command line does it: tsx, from that checkout's packages
async function load(root, file) {
  // resolved from where payload sits, because tsx is payload's dependency and not this repo's
  const require = createRequire(join(root, 'node_modules/payload/package.json'));
  const { tsImport } = await import(pathToFileURL(require.resolve('tsx/esm/api')).href);
  const tsconfig = join(root, 'tsconfig.json');
  const loaded = await tsImport(pathToFileURL(join(root, file)).href, {
    parentURL: pathToFileURL(join(root, 'package.json')).href,
    tsconfig: existsSync(tsconfig) ? tsconfig : false,
  });
  // tsx hands back the module, or the module inside a `default` when the file was read as commonjs
  return loaded.default?.default ?? loaded.default;
}

async function redirects(root) {
  const file = ['next.config.ts', 'next.config.mts', 'next.config.mjs', 'next.config.js'].find((name) => existsSync(join(root, name)));
  if (!file) return [];
  let config = await load(root, file);
  if (typeof config === 'function') config = await config('phase-production-build', { defaultConfig: {} });
  const rules = typeof config?.redirects === 'function' ? await config.redirects() : [];
  if (!Array.isArray(rules)) throw new Error(`${file}: redirects() did not return a list`);
  return rules.map((rule) => {
    if (typeof rule?.source !== 'string') throw new Error(`${file}: a redirect has no source`);
    return { method: 'GET', path: rule.source, group: 'redirects' };
  });
}

async function payloadEndpoints(root) {
  const file = ['src/payload.config.ts', 'payload.config.ts'].find((name) => existsSync(join(root, name)));
  if (!file) throw new Error(`no payload.config.ts under ${root}`);
  const config = await load(root, file);
  if (!Array.isArray(config?.collections) || !Array.isArray(config?.endpoints)) throw new Error(`${file} did not give a Payload config`);
  const api = config.routes?.api ?? '/api';
  const found = [];
  // `endpoints: false` on a collection or a global switches its part of the api off
  const add = (base, endpoints) => {
    for (const endpoint of Array.isArray(endpoints) ? endpoints : []) {
      if (typeof endpoint?.path !== 'string' || typeof endpoint?.method !== 'string') throw new Error(`an endpoint under ${base} has no path or method`);
      found.push({ method: endpoint.method.toUpperCase(), path: `${base}${endpoint.path === '/' ? '' : endpoint.path}`, group: 'payload' });
    }
  };
  add(api, config.endpoints);
  for (const collection of config.collections) add(`${api}/${collection.slug}`, collection.endpoints);
  for (const global of config.globals ?? []) add(`${api}/globals/${global.slug}`, global.endpoints);
  // Payload adds find, create, update and the rest to each collection's own list. Should a later version keep
  // them somewhere else, say so here instead of reporting every one of them as removed
  if (config.collections.some((c) => c.endpoints !== false) && !found.some((e) => e.path === `${api}/${config.collections[0].slug}`)) {
    throw new Error('the Payload config carries no endpoints for its collections: the inventory has to be taught where they are now');
  }
  return found;
}

export async function inventory(root = join(here, '../..')) {
  Object.assign(process.env, ENV);
  const found = [...appRoutes(root), ...(await redirects(root)), ...(await payloadEndpoints(root))];
  const byKey = new Map();
  for (const { method, path, group } of found) {
    const key = `${method} ${path}`;
    if (!byKey.has(key)) byKey.set(key, { key, method, path, group });
  }
  return { kit: 1, stack: 'next-payload', endpoints: [...byKey.values()].sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0)) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const at = process.argv.indexOf('--root');
  // whatever a config prints while it loads goes to the log, not into the json
  console.log = console.info = console.warn = console.error;
  let code = 0;
  let out = '';
  try {
    out = `${JSON.stringify(await inventory(at > 0 ? resolve(process.argv[at + 1] ?? '.') : undefined))}\n`;
  } catch (e) {
    console.error(`inventory: ${e?.stack ?? e}`);
    code = 1;
  }
  // leave once the json is written: nothing a config started is waited for
  process.stdout.write(out, () => process.exit(code));
}
