import { COMPANY, ICR_DEFINITION, INSITEX, PRODUCTS } from '../content/company.js'
import { FAQS } from '../content/faqs.js'
import { PAGE_TITLES } from './pageMeta.js'
import { PAGE_PATHS } from './routes.js'
import { SITE_NAME, SITE_URL } from './site.js'

// The two files for AI assistants (format: https://llmstxt.org). llms.txt is the short index
// of the site; llms-full.txt is the substance in one read: every question and answer, then
// every article. Google ignores both; some assistants and agents read them.

const oneLine = (s) => String(s || '').replace(/\s+/g, ' ').trim()
const link = (title, path, note) => `- [${oneLine(title)}](${SITE_URL}${path})${note ? `: ${oneLine(note)}` : ''}`
const section = (heading, lines) => (lines.length ? `\n## ${heading}\n\n${lines.join('\n')}\n` : '')
const listed = (docs) => docs.map((d) => link(d.title, d.path, oneLine(d.description).slice(0, 220)))

const INTRO = `# ${SITE_NAME}

> ${COMPANY.description}

${ICR_DEFINITION} It is the discipline Proxa Labs introduced and builds on.

${COMPANY.founder.name} founded Proxa Labs after 25 years in biopharma commercial learning. The company launched in July 2026 and is headquartered in Newark, Delaware.
`

/** @param {{ posts: object[], caseStudies: object[], videos: object[], pages: object[] }} content */
export function buildLlmsTxt({ posts, caseStudies, videos, pages }) {
  return (
    INTRO +
    section('Products', [
      link('Proxa Labs AI platform', '/platform', 'Four products in one closed loop: gaps found in assessment become new training content.'),
      ...PRODUCTS.map((p) => link(p.name, `/platform#${p.id}`, p.description)),
      link(INSITEX.name, '/insitex-lms', INSITEX.description),
    ]) +
    section('Services', [
      link('Advisory', '/advisory', 'Six fixed-scope engagements: AI strategy, readiness, technology, governance, infrastructure and org design.'),
      link('AI Literacy Program', '/ai-literacy', 'Six role-based AI training tracks, six weeks from kickoff to certification, on any LMS.'),
      link('Content Development', '/content-development', 'Training content built for MLR review, made with AI, by practitioners, or both.'),
      link('The Lab', '/the-lab', 'Structured AI experiments that take six to ten weeks and end with a business case.'),
    ]) +
    section('Articles', listed(posts)) +
    section('Case studies', listed(caseStudies)) +
    section('Videos', listed(videos)) +
    section('More pages', listed(pages)) +
    section('Company', [
      link('About', '/about', 'Who founded Proxa Labs and how every engagement works.'),
      link('News', '/news', 'Releases, announcements and research milestones.'),
      link('Contact', '/contact', 'Start with a 30-minute conversation.'),
    ]) +
    section('Optional', [link('Full text', '/llms-full.txt', 'Every question and answer on the site and every article, in one file.')])
  )
}

const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" }
// Text holds no bare "<" (lib/lexical.js escapes it), so each one opens a tag: keep what
// follows the tag's end. Nothing can be left over to form a new tag.
const withoutTags = (html) =>
  html
    .split('<')
    .map((part, i) => (i ? part.slice(part.indexOf('>') + 1) : part))
    .join('')
// A link to another site is a source, so it keeps its address.
const plain = (html) =>
  withoutTags(String(html || '').replace(/<br\s*\/?>/g, '\n').replace(/<a href="(https?:[^"]+)"[^>]*>([^<]*)<\/a>/g, '[$2]($1)'))
    .replace(/&(amp|lt|gt|quot|#39);/g, (m) => ENTITIES[m])
    .trim()

/**
 * An article body (the blocks lexicalToBody makes) as markdown. Pictures are left out.
 * @param {any[]} body
 */
export function bodyToMarkdown(body) {
  return body
    .map((b) => {
      if (b.type === 'p') return plain(b.html)
      // The article's own title is an H2 in the file, so its headings start one level down.
      if (b.type === 'h2') return `${'#'.repeat((b.level || 2) + 1)} ${b.text}`
      if (b.type === 'html') return plain(b.html.replace(/<li>/g, '\n- ')).replace(/\n{2,}/g, '\n')
      if (b.type === 'quote') return `> ${b.text}`
      if (b.type === 'takeaways') return `Key takeaways:\n${b.items.map((t) => `- ${t}`).join('\n')}`
      if (b.type === 'faq') return b.items.map((f) => `**${f.q}** ${f.a}`).join('\n\n')
      return ''
    })
    .filter(Boolean)
    .join('\n\n')
}

const displayDate = (iso) =>
  new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })

/** @param {{ path: string, title: string, date?: string | null, author?: string, text: string }[]} articles */
export function buildLlmsFullTxt(articles) {
  const answers = Object.entries(FAQS).map(
    ([page, items]) =>
      `\n## ${page === 'home' ? SITE_NAME : PAGE_TITLES[page].split(' · ')[0]}\n\nSource: ${SITE_URL}${PAGE_PATHS[page]}\n\n` +
      items.map((f) => `### ${f.question}\n\n${f.answer}\n`).join('\n'),
  )
  const texts = articles.map((a) => {
    const byline = [a.author ? `By ${a.author}` : '', a.date ? displayDate(a.date) : ''].filter(Boolean).join(', ')
    return `\n## ${a.title}\n\nSource: ${SITE_URL}${a.path}\n${byline ? `\n${byline}\n` : ''}\n${a.text}\n`
  })
  return INTRO + answers.join('') + texts.join('')
}
