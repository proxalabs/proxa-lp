import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

import { INDEXNOW_KEY, indexNowBody, pingIndexNow } from './indexNow.js'

const SITE = 'https://www.proxalabs.com'

test('the key file search engines check is served at the site root and holds the key', () => {
  assert.match(INDEXNOW_KEY, /^[a-f0-9]{32}$/)
  assert.equal(readFileSync(new URL(`../../public/${INDEXNOW_KEY}.txt`, import.meta.url), 'utf8').trim(), INDEXNOW_KEY)
})

test('only real page addresses are announced, each once and in full', () => {
  const body = indexNowBody(['/blog/a', '/blog', '/blog/a', '/', '/(frontend)/blog/[slug]', '/sitemap.xml', '/llms.txt', '/blog/rss.xml'])
  assert.equal(body.host, 'www.proxalabs.com')
  assert.equal(body.key, INDEXNOW_KEY)
  assert.deepEqual(body.urlList, [`${SITE}/blog/a`, `${SITE}/blog`, `${SITE}/`])
  assert.equal(indexNowBody(['/llms.txt']), null)
})

test('nothing is sent unless the server is the live site', async (t) => {
  const calls = []
  t.mock.method(globalThis, 'fetch', async (url, init) => { calls.push([url, JSON.parse(init.body)]); return new Response(null, { status: 200 }) })
  delete process.env.INDEXNOW
  await pingIndexNow(['/blog/a'])
  assert.equal(calls.length, 0)

  process.env.INDEXNOW = '1'
  t.after(() => { delete process.env.INDEXNOW })
  await pingIndexNow(['/blog/a'])
  assert.equal(calls.length, 1)
  assert.equal(calls[0][0], 'https://api.indexnow.org/indexnow')
  assert.deepEqual(calls[0][1].urlList, [`${SITE}/blog/a`])
})

test('a search engine that is down never breaks publishing', async (t) => {
  t.mock.method(console, 'warn', () => {})
  t.mock.method(globalThis, 'fetch', async () => { throw new Error('offline') })
  process.env.INDEXNOW = '1'
  t.after(() => { delete process.env.INDEXNOW })
  await pingIndexNow(['/blog/a'])
})
