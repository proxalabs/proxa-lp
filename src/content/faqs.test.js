import assert from 'node:assert/strict'
import { test } from 'node:test'

import { PAGE_PATHS } from '../lib/routes.js'
import { NOINDEX_PAGES } from '../lib/pageMeta.js'
import { FAQS, faqsFor } from './faqs.js'

const all = Object.entries(FAQS).flatMap(([page, items]) => items.map((item) => ({ page, ...item })))

test('questions belong to real pages that search engines may list', () => {
  for (const page of Object.keys(FAQS)) {
    assert.ok(PAGE_PATHS[page], `${page} is not a page`)
    assert.ok(!NOINDEX_PAGES.has(page), `${page} is hidden from search engines`)
  }
  assert.deepEqual(faqsFor('contact'), [])
})

test('every question is a question, asked once on the whole site', () => {
  const questions = all.map((f) => f.question)
  for (const q of questions) assert.match(q, /\?$/)
  assert.equal(new Set(questions).size, questions.length)
})

test('answers are short enough to be quoted whole', () => {
  for (const { question, answer } of all) {
    const words = answer.split(/\s+/).length
    assert.ok(words >= 6 && words <= 75, `"${question}" has an answer of ${words} words`)
  }
})

test('links in answers go to real pages', () => {
  for (const { question, link } of all) {
    if (!link) continue
    assert.ok(link.label, `"${question}" has a link without words`)
    assert.ok(link.page === 'article' ? link.slug : PAGE_PATHS[link.page], `"${question}" links nowhere`)
  }
})

// Search engines and AI assistants repeat these answers as facts about the company.
test('answers make no claim the site contradicts or cannot back up', () => {
  for (const { question, answer } of all) {
    assert.doesNotMatch(answer, /SOC ?2|\bonly\b.*\b(platform|company)\b|\bbest\b(?! Corporate)|leading|guarantee/i, `"${question}"`)
  }
})
