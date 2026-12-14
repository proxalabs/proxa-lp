import assert from 'node:assert/strict'
import { test } from 'node:test'

import { COMPANY, PRODUCTS } from '../content/company.js'
import { buildArticleLd, buildAuthorLd, buildBreadcrumbLd, buildCollectionLd, buildFaqLd, buildPageLd, buildSiteLd, buildVideosLd, jsonLdString, personId } from './jsonLd.js'

test('jsonLdString cannot close its own script tag', () => {
  const out = jsonLdString({ name: '</script><script>alert(1)</script>' })
  assert.ok(!out.includes('</script>'))
  assert.ok(!out.includes('<'))
})

test('jsonLdString still parses back to the same data', () => {
  const data = { '@type': 'Article', headline: 'A < B & "C"', n: 3 }
  assert.deepEqual(JSON.parse(jsonLdString(data)), data)
})

// ── builders ────────────────────────────────────────────────────────────────
const SITE = 'https://www.proxalabs.com'

test('the site graph describes the organisation and a searchable website', () => {
  const graph = buildSiteLd()['@graph']
  const org = graph.find((n) => n['@type'] === 'Organization')
  const site = graph.find((n) => n['@type'] === 'WebSite')
  assert.equal(org['@id'], `${SITE}/#org`)
  assert.equal(org.logo.url, `${SITE}/assets/proxa_horiz.png`)
  assert.equal(site.publisher['@id'], `${SITE}/#org`)
  assert.equal(site.potentialAction['@type'], 'SearchAction')
  assert.equal(site.potentialAction.target.urlTemplate, `${SITE}/search?q={search_term_string}`)
})

test('an article is a BlogPosting with dates, an absolute image and its author', () => {
  const ld = buildArticleLd(
    { title: 'The Readiness Gap', description: 'Why it matters.', thumb: '/api/media/file/a.png', isoDate: '2026-06-22T00:00:00.000Z', updatedAt: '2026-07-01T10:00:00.000Z', author: { name: 'John Royer' }, pillar: 'Evidence', tags: ['ai', 'readiness'] },
    `${SITE}/blog/the-readiness-gap`,
  )
  assert.equal(ld['@type'], 'BlogPosting')
  assert.equal(ld.headline, 'The Readiness Gap')
  assert.deepEqual(ld.image, [`${SITE}/api/media/file/a.png`])
  assert.equal(ld.datePublished, '2026-06-22T00:00:00.000Z')
  assert.equal(ld.dateModified, '2026-07-01T10:00:00.000Z')
  assert.equal(ld.author['@type'], 'Person')
  assert.equal(ld.author.name, 'John Royer')
  assert.equal(ld.publisher['@id'], `${SITE}/#org`)
  assert.equal(ld.mainEntityOfPage['@id'], `${SITE}/blog/the-readiness-gap`)
  assert.equal(ld.articleSection, 'Evidence')
  assert.equal(ld.keywords, 'ai, readiness')
})

test('an article with a hidden or missing author is attributed to the organisation', () => {
  const hidden = buildArticleLd({ title: 'T', author: { name: 'Jane' }, hideAuthor: true }, `${SITE}/blog/t`)
  const none = buildArticleLd({ title: 'T', author: { name: '' } }, `${SITE}/blog/t`)
  for (const ld of [hidden, none]) assert.deepEqual(ld.author, { '@id': `${SITE}/#org` })
  assert.equal(none.datePublished, undefined)
  assert.equal(none.image, undefined)
})

test('a case study can be typed as a plain Article', () => {
  assert.equal(buildArticleLd({ title: 'T' }, `${SITE}/case-studies/t`, 'Article')['@type'], 'Article')
})

test('a very long headline is cut to what search engines accept', () => {
  assert.ok(buildArticleLd({ title: 'x'.repeat(200) }, `${SITE}/blog/x`).headline.length <= 110)
})

test('breadcrumbs are numbered in order', () => {
  const ld = buildBreadcrumbLd([{ name: 'Home', url: `${SITE}/` }, { name: 'Blog', url: `${SITE}/blog` }])
  assert.deepEqual(ld.itemListElement.map((i) => [i.position, i.name]), [[1, 'Home'], [2, 'Blog']])
})

test('FAQ data needs both a question and an answer', () => {
  assert.equal(buildFaqLd([]), null)
  assert.equal(buildFaqLd([{ q: 'Q?', a: '' }]), null)
  assert.equal(buildFaqLd([{ q: 'Q?', a: 'A.' }]).mainEntity[0].acceptedAnswer.text, 'A.')
})

test('videos without a thumbnail or date are left out rather than emitted invalid', () => {
  const ld = buildVideosLd([
    { title: 'YouTube one', videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', isoDate: '2026-06-01T00:00:00.000Z', description: 'D', transcript: 'T' },
    { title: 'No date', videoUrl: 'https://youtu.be/dQw4w9WgXcQ' },
    { title: 'No thumbnail', videoUrl: 'https://cdn.example.com/v.mp4', isoDate: '2026-06-01T00:00:00.000Z' },
    { title: 'Hidden', videoUrl: 'https://youtu.be/dQw4w9WgXcQ', isoDate: '2026-06-01T00:00:00.000Z', noindex: true },
  ])
  assert.equal(ld['@graph'].length, 1)
  const v = ld['@graph'][0]
  assert.equal(v.thumbnailUrl, 'https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg')
  assert.equal(v.embedUrl, 'https://www.youtube.com/embed/dQw4w9WgXcQ')
  assert.equal(v.uploadDate, '2026-06-01T00:00:00.000Z')
  assert.equal(v.transcript, 'T')
  assert.equal(buildVideosLd([]), null)
})

test('the organisation says who founded it, what it knows and how to reach it', () => {
  const graph = buildSiteLd()['@graph']
  const org = graph.find((n) => n['@type'] === 'Organization')
  const founder = graph.find((n) => n['@type'] === 'Person')
  assert.equal(org.founder['@id'], founder['@id'])
  assert.equal(founder.name, COMPANY.founder.name)
  assert.equal(founder.worksFor['@id'], `${SITE}/#org`)
  assert.equal(org.contactPoint.url, `${SITE}/contact`)
  assert.deepEqual(org.knowsAbout, COMPANY.topics)
  assert.deepEqual(org.sameAs || [], COMPANY.profiles)
  for (const url of COMPANY.profiles) assert.match(url, /^https:\/\//)
})

// Every fixed page is a WebPage, plus the thing it is about where there is one.
const pageNodes = (id, extra = {}) => buildPageLd(id, { name: 'N', description: 'D', url: `${SITE}/${id}`, ...extra })['@graph']

test('every fixed page is a page of the site, in English', () => {
  for (const [id, type] of [['home', 'WebPage'], ['about', 'AboutPage'], ['contact', 'ContactPage'], ['newsletter', 'WebPage'], ['advisory', 'WebPage']]) {
    const [page] = pageNodes(id)
    assert.equal(page['@type'], type)
    assert.equal(page['@id'], `${SITE}/${id}`)
    assert.equal(page.isPartOf['@id'], `${SITE}/#website`)
    assert.equal(page.inLanguage, 'en-US')
  }
})

test('the home, about and contact pages are about the organisation', () => {
  for (const id of ['home', 'about', 'contact']) assert.equal(pageNodes(id)[0].about['@id'], `${SITE}/#org`)
})

test('a page carries its share image and the day its copy changed', () => {
  const [page] = pageNodes('about', { image: '/og/about.jpg', updatedAt: '2026-12-13' })
  assert.equal(page.primaryImageOfPage.url, `${SITE}/og/about.jpg`)
  assert.equal(page.dateModified, '2026-12-13')
})

test('a service page names the organisation as its provider', () => {
  const [page, service] = pageNodes('advisory')
  assert.equal(service['@type'], 'Service')
  assert.equal(service.provider['@id'], `${SITE}/#org`)
  assert.equal(page.mainEntity['@id'], service['@id'])
})

test('the platform is software made of its four products, with no invented rating or price', () => {
  const [page, platform] = pageNodes('platform')
  assert.equal(platform['@type'], 'SoftwareApplication')
  assert.equal(page.mainEntity['@id'], platform['@id'])
  assert.deepEqual(platform.hasPart.map((p) => p.name), PRODUCTS.map((p) => p.name))
  for (const product of platform.hasPart) {
    assert.equal(product['@type'], 'SoftwareApplication')
    assert.match(product.url, /\/platform#(forge|cue|stage|trace)$/)
  }
  assert.equal(pageNodes('insitex')[1].name, 'InsiteX LMS')
  assert.doesNotMatch(JSON.stringify(pageNodes('platform')), /"(aggregateRating|review|offers)":/)
})

test('an author is the same person in their articles and on their own page', () => {
  const article = buildArticleLd({ title: 'T', author: { name: 'John Royer', role: 'Partner', slug: 'john-royer' }, words: 900 }, `${SITE}/blog/t`)
  const profile = buildAuthorLd({ name: 'John Royer', role: 'Partner', bio: 'Bio.', slug: 'john-royer', headshot: '/api/media/file/j.jpg', links: ['https://www.linkedin.com/in/x'] })
  assert.equal(article.author['@id'], personId('John Royer'))
  assert.equal(article.author.url, `${SITE}/authors/john-royer`)
  assert.equal(article.wordCount, 900)
  assert.equal(profile['@type'], 'ProfilePage')
  assert.equal(profile.mainEntity['@id'], article.author['@id'])
  assert.equal(profile.mainEntity.image, `${SITE}/api/media/file/j.jpg`)
  assert.deepEqual(profile.mainEntity.sameAs, ['https://www.linkedin.com/in/x'])
  // The founder named on every page is that same person too.
  assert.equal(buildSiteLd()['@graph'].find((n) => n['@type'] === 'Person')['@id'], article.author['@id'])
})

test('a listing page carries its items in order', () => {
  const ld = buildCollectionLd({ name: 'Blog', url: `${SITE}/blog`, type: 'Blog' }, [{ name: 'A', url: `${SITE}/blog/a` }, { name: 'B', url: `${SITE}/blog/b` }])
  assert.equal(ld['@type'], 'Blog')
  assert.deepEqual(ld.mainEntity.itemListElement.map((i) => [i.position, i.url]), [[1, `${SITE}/blog/a`], [2, `${SITE}/blog/b`]])
})

test('articles by the company are by the organisation, not by a person of that name', () => {
  const author = { name: 'Proxa Labs', slug: 'proxa-labs', bio: 'B.', links: [] }
  const article = buildArticleLd({ title: 'T', author }, `${SITE}/blog/t`)
  assert.deepEqual(article.author, { '@type': 'Organization', '@id': `${SITE}/#org`, name: 'Proxa Labs', url: `${SITE}/authors/proxa-labs` })
  const profile = buildAuthorLd(author)
  assert.equal(profile.mainEntity['@type'], 'Organization')
  assert.equal(profile.mainEntity['@id'], `${SITE}/#org`)
  assert.ok(!('jobTitle' in profile.mainEntity) && !('worksFor' in profile.mainEntity))
})
