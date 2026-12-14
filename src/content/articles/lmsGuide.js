import { SOURCES as S, cite, h2, h3, p, takeaways, to, ul } from './sources.js'

export const lmsGuide = {
  slug: 'how-to-choose-lms-biopharma-sales-training',
  title: 'How to Choose an LMS for Biopharma Sales Training',
  description: 'What a biopharma sales training LMS has to do: defensible records, the content you already own, approved materials, and evidence beyond completion rates.',
  category: 'Buyer Guide',
  image: { src: '/assets/blog/guide-biopharma-lms.jpg', alt: 'A stack of training record cards, one marked with an orange check' },
  summary: 'The right LMS for a biopharma sales team keeps records you can defend, runs the content you already own, stays in step with your approved materials, and can show more than who finished a course.',
  body: [
    p('Most advice about pharma learning management systems is written for manufacturing and quality training. Sales training has different reviewers, different content and a different question to answer: can this rep handle the conversation? An LMS that suits one group can frustrate the other.'),
    p('Proxa Labs makes an LMS for biopharma, InsiteX. This guide sticks to what any buyer should check, whoever they buy from.'),

    h2('What do the rules expect of sales training?'),
    p('No single rule tells you how to train a sales force. Three public documents show what your program may be measured against.'),
    ul(
      `The ${cite(S.phrmaCode, 'PhRMA Code')} says companies should train representatives on the laws, regulations and codes that govern their work, make sure they know the science and the product, and assess them periodically.`,
      `The ${cite(S.oig, 'HHS Office of Inspector General')} says everyone should receive compliance training at least once a year, with targeted sessions based on a person’s role and its risks.`,
      `The ${cite(S.doj, 'Department of Justice')} gives prosecutors questions to ask about a company’s compliance program. They include how it measured the effectiveness of its training, and whether it looked at the effect on employee behavior.`,
    ),
    p('The last one matters most when you choose a system. A completion report answers “who took it”. It does not answer “did it change what they do”.'),

    h2('Seven things to check'),
    h3('1. Will it run the content you already have?'),
    p(`Many biopharma libraries hold SCORM courses, and some still hold older AICC ones. Test your real files, not the vendor’s samples. Ask about ${cite(S.cmi5, 'cmi5')} too: it was designed as a more flexible alternative to both.`),
    h3('2. Is the audit trail good enough?'),
    p(`FDA’s rule on electronic records asks for ${cite(S.part11Controls, 'secure, computer-generated, time-stamped audit trails')} in which a change never hides what was recorded before. That rule covers ${cite(S.part11Scope, 'records required by FDA’s regulations')}, and your regulatory team can tell you whether any of your commercial training records fall under it. It is a sensible standard to ask for either way.`),
    h3('3. How long are records kept?'),
    p(`Longer than feels necessary. Under the False Claims Act, a case can be brought ${cite(S.falseClaims, 'up to 10 years after a violation')} in some circumstances. Ask how long records are kept, in what form, and what happens to them if you change systems.`),
    h3('4. Does it stay in step with approved content?'),
    p('When a label changes, the old module has to stop. Ask to see how the LMS learns that a document was updated or withdrawn in your content approval system, and how quickly the course follows.'),
    h3('5. Who can see and change what?'),
    p('Look for single sign-on and permissions that match your real teams: learning, content, compliance and IT. Ask how quickly access ends when someone leaves.'),
    h3('6. What can it tell you besides completions?'),
    p('Ask for a report showing which skills a region is weak on. If the system only records attendance and quiz scores, you will need something else to answer the Department of Justice’s question.'),
    h3('7. Can you add AI later without starting again?'),
    p('You may not be ready for AI today. Ask whether learners, content and records carry over when you add it, or whether it means a migration.'),

    h2('Is an LMS enough to show that reps are ready?'),
    p(`Not by itself. An LMS is the system of record for what was assigned and completed. Readiness is what a rep can do when a conversation goes off script, and that has to be observed and scored. We make that argument in full in ${to('/blog/the-readiness-gap', 'The Readiness Gap')}.`),

    h2('Where InsiteX fits'),
    p(`${to('/insitex-lms', 'InsiteX')} is a learning management system built for biopharma. It supports SCORM, AICC and PMRC, has a two-way integration with Veeva PromoMats and Vault, and keeps training records for 10 years. Forge, Cue and Stage can be added on top of it later without a migration.`),
    takeaways(
      'Test the system with your own course files, including the oldest ones.',
      'Ask for an audit trail that never overwrites history, and records kept for up to 10 years.',
      'Make sure a label change reaches the course, not only the document system.',
      'Plan how you will show changed behavior, because completions do not.',
    ),
    p('This guide is general information, not legal advice. Ask your own counsel how these rules apply to you.'),
  ],
  faqs: [
    { q: 'What is the best LMS for pharmaceutical sales training?', a: 'There is no single best one. For a sales team, shortlist systems that run your existing SCORM or AICC content, keep a tamper-evident audit trail, stay in step with your content approval system, and can report on skills as well as completions. Then test them with your own files.' },
    { q: 'Does 21 CFR Part 11 apply to sales training records?', a: 'Part 11 covers electronic records that FDA regulations require a company to keep. Whether any commercial training records fall under it depends on your situation, so ask your regulatory team. Its audit trail requirements are a useful standard even where it does not apply.' },
    { q: 'How often should pharma sales reps be trained on compliance?', a: 'The HHS Office of Inspector General recommends compliance training at least once a year for everyone, plus targeted training by role. The PhRMA Code adds that companies should assess representatives periodically and provide extra training as needed.' },
    { q: 'How long should training records be kept?', a: 'Ten years is a useful reference point, because the False Claims Act allows some cases to be brought up to 10 years after a violation. Your legal team should set the period for your company.' },
    { q: 'What is the difference between an LMS and a readiness platform?', a: 'An LMS records what was assigned and completed. A readiness platform measures what a rep can do, usually by scoring practice conversations, and uses the result to decide what they work on next. Many teams use both.' },
  ],
  sources: [S.phrmaCode, S.oig, S.doj, S.cmi5, S.part11Controls, S.part11Scope, S.falseClaims],
}
