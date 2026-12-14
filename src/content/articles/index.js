import { aiContentGuide } from './aiContentGuide.js'
import { aiRoleplayGuide } from './aiRoleplayGuide.js'
import { euAiAct } from './euAiAct.js'
import { lmsGuide } from './lmsGuide.js'
import { SOURCES as S, h2, ol } from './sources.js'
import { trainingRetention } from './trainingRetention.js'

// Articles written by Proxa Labs, and the questions added to the ones already published.
// scripts/publish-articles.ts puts them in the CMS once. From then on the CMS is the place
// to edit them: changing a file here does not change the published article.

/** In the order the blog shows them. */
export const ARTICLES = [aiRoleplayGuide, aiContentGuide, lmsGuide, trainingRetention, euAiAct]

export const PUBLISHED_ON = '2026-12-14T12:00:00.000Z'

const attr = (s) => s.replace(/&/g, '&amp;')

/**
 * What closes an article: its questions and answers, then the list of sources.
 * @param {{ faqs: { q: string, a: string }[], sources: { title: string, publisher: string, url: string }[] }} article
 */
export const endMatter = ({ faqs, sources }, sourcesHeading = 'Further reading') => [
  h2('Frequently asked questions'),
  { type: 'faq', items: faqs },
  h2(sourcesHeading),
  ol(...sources.map((s) => `<a href="${attr(s.url)}" target="_blank">${s.title}</a>. ${s.publisher}.`)),
]

/** @param {{ body: object[], faqs: { q: string, a: string }[], sources: { title: string, publisher: string, url: string }[] }} article */
export const articleBody = (article) => [...article.body, ...endMatter(article, 'Sources')]

// By address. The answers only repeat what each article says. The July 2026 press release
// is left out: it is a dated announcement.
export const ADDITIONS = {
  'the-readiness-gap': {
    faqs: [
      { q: 'What is the readiness gap?', a: 'It is the gap between what commercial training measures and what leaders need to know. Completions, certifications and hours show activity. They do not show whether the field can execute the strategy in front of a customer.' },
      { q: 'What is Intelligent Commercial Readiness?', a: 'It is the discipline of ensuring a commercial organization’s people are demonstrably capable of executing what the strategy requires, measured continuously and backed by evidence.' },
      { q: 'Why can’t an LMS show whether the field is ready?', a: 'An LMS answers what was assigned and completed. Readiness is what a rep can do when a call goes somewhere unscripted, so it has to be measured in performance and not inferred from course completions.' },
      { q: 'What is a closed-loop learning system?', a: 'It is one where the output of the last stage becomes the input to the first. When assessment shows reps failing an objection, the system uses that finding to create the training that addresses it, then checks whether the fix worked.' },
    ],
    sources: [S.decay, S.testing, S.doj],
  },
  'how-intelligent-commercial-readiness-works': {
    faqs: [
      { q: 'How does Intelligent Commercial Readiness work?', a: 'Commercial and learning agree on four or five capabilities a launch needs. Reps are scored against them every quarter in simulated conversations. Each rep then works on the capability where their own score is weak.' },
      { q: 'How many capabilities should we measure?', a: 'Four or five is enough, as long as each one is written as a behavior you can observe. For example: can a rep answer a specific objection accurately, stay inside the label, and keep control of the conversation?' },
      { q: 'How often should reps be assessed?', a: 'Every quarter, alongside the cycle meeting where managers already review performance. Capability declines without attention, and a quarterly score catches the decline while it is happening.' },
      { q: 'What if most reps score low before a launch?', a: 'Commercial has to act on it. The options are to add field support where that conversation matters most, to reduce the initial target list, or to move the launch date. Sending the result back to learning as a training problem is the most common way this fails.' },
      { q: 'Where should we start?', a: 'Put the commercial leader and the learning leader for your next launch in a room for two hours. Write down four or five things a rep has to be able to do, in behavioral terms that both sides agree on.' },
    ],
    sources: [S.simulation, S.spacing, S.llmJudge],
  },
  'ready-for-what-ai-readiness': {
    faqs: [
      { q: 'What does AI readiness mean for a learning team?', a: 'It means being able to produce content, build processes and personalize learning with AI as part of daily work, inside regulatory lines. Literacy, governance and compliance are the foundation for that, not the finish line.' },
      { q: 'Why do AI pilots fail?', a: 'Pilots rarely fail on technology. They fail because the technology never enters how the team actually works. When the novelty fades, nothing holds it in place.' },
      { q: 'What order should AI readiness work follow?', a: 'Literacy first, because people have to be able to tell good output from bad. Governance second, so they know what they can build without asking. Compliance third, designed in from the start.' },
      { q: 'What does AI literacy look like in practice?', a: 'It is knowing when AI should do part of a task, and which part. Using an AI tool to clean up slides is not the same thing.' },
    ],
    sources: [S.aiOmnibus, S.nistGenAi],
  },
}
