import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { test } from 'node:test'

import { validateSlug } from '../../fields/slugRules.js'
import { bodyToLexical, lexicalToBody } from '../../lib/lexical.js'
import { PAGE_PATHS } from '../../lib/routes.js'
import { ADDITIONS, ARTICLES, articleBody, endMatter } from './index.js'

const PUBLISHED = ['the-readiness-gap', 'how-intelligent-commercial-readiness-works', 'ready-for-what-ai-readiness']
const links = (blocks) => [...JSON.stringify(blocks).matchAll(/href=\\"([^\\]+)\\"/g)].map((m) => m[1])
const external = (blocks) => new Set(links(blocks).filter((h) => h.startsWith('http')))

test('every article has what a listing, a search result and a share preview need', () => {
  const slugs = [...ARTICLES.map((a) => a.slug), ...PUBLISHED]
  assert.equal(new Set(slugs).size, slugs.length)
  for (const a of ARTICLES) {
    assert.equal(validateSlug(a.slug), true, a.slug)
    const title = a.metaTitle || a.title
    assert.ok(title.length >= 25 && title.length <= 62, `${a.slug}: title ${title.length}`)
    assert.ok(a.description.length >= 70 && a.description.length <= 160, `${a.slug}: description ${a.description.length}`)
    assert.ok(a.summary && a.category, a.slug)
    assert.ok(a.image.alt, a.slug)
    assert.ok(existsSync(new URL(`../../../public${a.image.src}`, import.meta.url)), a.image.src)
  }
})

test('every source is cited in the text, and nothing is cited that is not a source', () => {
  for (const a of ARTICLES) {
    assert.ok(a.sources.length >= 3, a.slug)
    const cited = external(a.body)
    const listed = new Set(a.sources.map((s) => s.url))
    assert.deepEqual([...cited].filter((u) => !listed.has(u)), [], `${a.slug}: cited but not listed`)
    assert.deepEqual([...listed].filter((u) => !cited.has(u)), [], `${a.slug}: listed but not cited`)
    for (const s of a.sources) assert.ok(s.title && s.publisher && s.url.startsWith('https://'), s.url)
  }
})

test('links to our own pages go to pages that exist', () => {
  const known = new Set([...Object.values(PAGE_PATHS), ...[...ARTICLES.map((a) => a.slug), ...PUBLISHED].map((s) => `/blog/${s}`)])
  for (const a of ARTICLES) for (const href of links(a.body).filter((h) => h.startsWith('/'))) assert.ok(known.has(href.split('#')[0]), `${a.slug}: ${href}`)
})

test('every article ends with questions and answers, then its sources', () => {
  for (const a of ARTICLES) {
    const body = articleBody(a)
    assert.deepEqual(body.filter((b) => b.type === 'h2' && !b.level).slice(-2).map((b) => b.text), ['Frequently asked questions', 'Sources'])
    const faq = body.find((b) => b.type === 'faq')
    assert.ok(faq.items.length >= 4, a.slug)
    for (const f of faq.items) assert.ok(f.q.endsWith('?') && f.a.length > 40 && !/<|\bhttps?:/.test(f.a), f.q)
  }
})

test('nothing talks about price', () => {
  for (const x of [...ARTICLES, ...Object.values(ADDITIONS)]) assert.doesNotMatch(JSON.stringify(x), /pric(e|ing)|\bper (user|seat)\b|\$\d/i)
})

test('the three published articles get questions and further reading, and the press release is left alone', () => {
  assert.deepEqual(Object.keys(ADDITIONS).sort(), [...PUBLISHED].sort())
  for (const [slug, extra] of Object.entries(ADDITIONS)) {
    assert.ok(extra.faqs.length >= 4 && extra.sources.length >= 2, slug)
    assert.deepEqual(endMatter(extra).filter((b) => b.type === 'h2').map((b) => b.text), ['Frequently asked questions', 'Further reading'])
  }
})

test('links, questions and the source list survive the trip through the CMS', () => {
  for (const a of ARTICLES) {
    const { body, toc } = lexicalToBody(bodyToLexical(articleBody(a)))
    const html = body.map((b) => b.html || '').join('')
    for (const s of a.sources) assert.ok(html.split(`href="${s.url.replace(/&/g, '&amp;')}"`).length >= 3, `${a.slug}: ${s.url}`)
    assert.equal(body.find((b) => b.type === 'faq').items.length, a.faqs.length)
    assert.equal(toc.at(-1).label, 'Sources')
  }
})
