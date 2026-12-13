import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { test } from 'node:test'

import { COPY_UPDATED, NOINDEX_PAGES, PAGE_DESCRIPTIONS, PAGE_TITLES } from './pageMeta.js'
import { PAGE_PATHS } from './routes.js'
import { SHARE_CARDS, shareCardFor } from '../content/shareCards.js'

const listedPages = Object.keys(PAGE_PATHS).filter((id) => !NOINDEX_PAGES.has(id))

test('every page search engines may list has its own share card, made and on disk', () => {
  for (const id of listedPages) {
    assert.ok(SHARE_CARDS[id], `${id} has no share card (add it, then run scripts/make-og-image.mjs)`)
    assert.ok(existsSync(new URL(`../../public${shareCardFor(id)}`, import.meta.url)), `${shareCardFor(id)} is missing: run scripts/make-og-image.mjs`)
  }
  assert.equal(shareCardFor('search'), null)
})

test('every fixed page says when its copy last changed, and never a day to come', () => {
  const listings = ['blog', 'newsHub', 'caseStudies', 'videos'] // dated by what they list
  for (const id of listedPages.filter((p) => !listings.includes(p))) {
    assert.match(COPY_UPDATED[id] || '', /^\d{4}-\d{2}-\d{2}$/, id)
    assert.ok(Date.parse(COPY_UPDATED[id]) <= Date.now(), id)
  }
})

// Google cuts a title at about 60 characters and a description at about 160.
test('titles and descriptions fit what search engines show, and no two are the same', () => {
  for (const id of listedPages) {
    assert.ok(PAGE_TITLES[id].length >= 25 && PAGE_TITLES[id].length <= 62, `${id} title is ${PAGE_TITLES[id].length} characters`)
    assert.ok(PAGE_DESCRIPTIONS[id].length >= 70 && PAGE_DESCRIPTIONS[id].length <= 160, `${id} description is ${PAGE_DESCRIPTIONS[id].length} characters`)
  }
  for (const set of [PAGE_TITLES, PAGE_DESCRIPTIONS]) {
    const texts = listedPages.map((id) => set[id])
    assert.equal(new Set(texts).size, texts.length)
  }
})
