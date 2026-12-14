import assert from 'node:assert/strict'
import { test } from 'node:test'

import { FAQS } from '../content/faqs.js'
import { bodyToMarkdown, buildLlmsFullTxt, buildLlmsTxt } from './llms.js'

const SITE = 'https://www.proxalabs.com'
const post = { path: '/blog/a', title: 'Post A', description: 'About\n A.', date: '2026-06-22T12:00:00.000Z' }
const listed = { posts: [post], caseStudies: [], videos: [], pages: [] }

// https://llmstxt.org: one H1, a summary in a blockquote, then H2 sections of links.
test('llms.txt has the shape the format asks for', () => {
  const txt = buildLlmsTxt(listed)
  const lines = txt.split('\n')
  assert.equal(lines[0], '# Proxa Labs')
  assert.match(txt, /\n> Proxa Labs is /)
  assert.equal(lines.filter((l) => /^# /.test(l)).length, 1)
  const sections = txt.split(/\n## /).slice(1)
  assert.ok(sections.length >= 4)
  for (const s of sections) for (const l of s.split('\n').slice(1).filter(Boolean)) assert.match(l, /^- \[[^\]]+\]\(https:\/\/www\.proxalabs\.com[^)]*\)/)
})

test('llms.txt names every product, lists what is published and leaves out empty sections', () => {
  const txt = buildLlmsTxt(listed)
  for (const name of ['Proxa Forge', 'Proxa Cue', 'Proxa Stage', 'Proxa Trace', 'InsiteX LMS']) assert.ok(txt.includes(`[${name}]`), name)
  assert.ok(txt.includes(`- [Post A](${SITE}/blog/a): About A.`))
  assert.ok(txt.includes(`${SITE}/llms-full.txt`))
  assert.ok(!txt.includes('Case studies'))
})

test('llms-full.txt carries every answer and every article in full', () => {
  const txt = buildLlmsFullTxt([{ ...post, author: 'John Royer', text: 'The whole article.' }])
  for (const { question, answer } of Object.values(FAQS).flat()) {
    assert.ok(txt.includes(question), question)
    assert.ok(txt.includes(answer), question)
  }
  assert.ok(txt.includes(`Source: ${SITE}/blog/a`))
  assert.ok(txt.includes('By John Royer, June 22, 2026'))
  assert.ok(txt.includes('The whole article.'))
})

test('an article body becomes plain markdown', () => {
  const md = bodyToMarkdown([
    { type: 'p', html: 'Reps &amp; <strong>managers</strong> read <a href="/blog/b">this</a>.' },
    { type: 'h2', level: 3, text: 'A heading' },
    { type: 'html', html: '<ul><li>One</li><li>Two</li></ul>' },
    { type: 'quote', text: 'Quoted.' },
    { type: 'takeaways', items: ['T1'] },
    { type: 'faq', items: [{ q: 'Q?', a: 'A.' }] },
    { type: 'image', src: '/x.png', alt: 'A chart' },
  ])
  assert.equal(md, ['Reps & managers read this.', '#### A heading', '- One\n- Two', '> Quoted.', 'Key takeaways:\n- T1', '**Q?** A.'].join('\n\n'))
})

test('no tag survives, however the HTML is nested or cut off', () => {
  const md = (html) => bodyToMarkdown([{ type: 'p', html }])
  for (const html of ['a <scr<b>ipt>b', 'a <<b>script>b', 'a <b', 'a <SCRIPT src="x">b</SCRIPT>']) assert.ok(!md(html).includes('<'), html)
  assert.equal(md('if 2 &lt; 3 &amp;&amp; <em>so on</em>'), 'if 2 < 3 && so on')
})

test('a link to another site keeps its address, so a source can still be followed', () => {
  const md = bodyToMarkdown([{ type: 'html', html: '<ol><li><a href="https://x.org/a?b=1&amp;c=2" target="_blank" rel="noopener noreferrer">A study</a>, X</li></ol>' }])
  assert.equal(md, '- [A study](https://x.org/a?b=1&c=2), X')
})
