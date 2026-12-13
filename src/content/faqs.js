import { ICR_DEFINITION, COMPANY, INSITEX, PRODUCTS } from './company.js'

// Questions and answers shown at the foot of the fixed pages, keyed by page (see
// components/FixedPage.tsx). The same text goes into the page's FAQ structured data and
// llms-full.txt, which is how search engines and AI assistants pick up a quotable answer.
//
// Each answer starts with the answer, stands on its own when quoted without the page, and
// only says what the page (or another page of the site) already says. When a fact changes
// on a page, change it here too. `link` adds one link after the answer.

const [forge, cue, stage, trace] = PRODUCTS.map((p) => p.description)

export const FAQS = {
  home: [
    {
      question: 'What is Proxa Labs?',
      answer: COMPANY.description,
      link: { label: 'About Proxa Labs', page: 'about' },
    },
    {
      question: 'What is Intelligent Commercial Readiness?',
      answer: `${ICR_DEFINITION} Instead of counting completed training, it measures what reps can actually do and uses training to close the gaps it finds.`,
      link: { label: 'Read The Readiness Gap', page: 'article', slug: 'the-readiness-gap' },
    },
    {
      question: 'Who is Proxa Labs for?',
      answer:
        'Proxa Labs works with commercial learning and development (L&D) leaders in biopharma: the people responsible for onboarding, launch training and certification of field teams, who are now being asked to deliver on AI as well.',
      link: { label: 'See the advisory services', page: 'advisory' },
    },
    {
      question: 'What do Forge, Cue, Stage and Trace do?',
      answer:
        'They are the four products of the Proxa Labs AI platform. Forge creates training content, Cue delivers it as adaptive learning, Stage assesses reps in AI roleplay, and Trace records the evidence that they are ready. When Stage finds a gap, it goes back to Forge as a brief for new content.',
      link: { label: 'Explore the platform', page: 'platform' },
    },
    {
      question: 'How is this different from a traditional LMS?',
      answer:
        'A traditional learning management system records what was assigned and completed. Proxa Labs measures whether a rep can handle the conversation, then changes the training when they cannot. Teams that need a dependable LMS first can start with InsiteX and add the AI products later on the same system.',
      link: { label: 'Compare InsiteX and the AI platform', page: 'insitex' },
    },
    {
      question: 'Who founded Proxa Labs?',
      answer:
        'John Royer founded Proxa Labs after 25 years in biopharma commercial learning, including global commercial learning leadership at AstraZeneca. He received the Vanguard Award for Best Corporate Learning Program. Proxa Labs formally launched in July 2026 and is headquartered in Newark, Delaware.',
      link: { label: 'Read the launch announcement', page: 'article', slug: 'proxa-labs-launches-to-bring-intelligent-commercial-readiness-to-biopharma' },
    },
    {
      question: 'How do we get started?',
      answer:
        'With a 30-minute conversation and no demo. Every engagement then starts the same way: define the problem, assess how ready the organization is, and run a structured experiment before money is committed to a solution.',
      link: { label: 'Book a consult', page: 'contact' },
    },
  ],

  platform: [
    { question: 'What is Proxa Forge?', answer: forge },
    { question: 'What is Proxa Cue?', answer: cue },
    { question: 'What is Proxa Stage?', answer: stage },
    { question: 'What is Proxa Trace?', answer: trace },
    {
      question: 'What does “closed loop” mean?',
      answer:
        'Assessment results flow back into content. When Stage shows that reps fall short on a specific competency, the gap goes to Forge as a content brief. Forge drafts the remediation content, it passes MLR pre-checks, and Cue delivers it before the next training cycle.',
      link: { label: 'Read how the practice runs', page: 'article', slug: 'how-intelligent-commercial-readiness-works' },
    },
    {
      question: 'Does the platform work with InsiteX and Veeva?',
      answer:
        'Yes. Learner records flow from InsiteX into Cue without a data migration, content made in Forge publishes to the InsiteX library, and Stage results are logged in InsiteX as completion and competency records. Forge also fits the Veeva PromoMats workflow.',
      link: { label: 'See InsiteX LMS', page: 'insitex' },
    },
  ],

  advisory: [
    {
      question: 'What AI advisory services does Proxa Labs offer?',
      answer:
        'Six fixed-scope engagements for biopharma commercial L&D: an AI strategy and roadmap workshop, an AI readiness and maturity assessment, a learning technology and GenAI assessment, an AI governance and compliance framework, a learning infrastructure assessment, and AI-optimized org design.',
    },
    {
      question: 'How long does an AI readiness assessment take?',
      answer:
        'Four weeks. The AI Readiness & Maturity Assessment shows where you stand, where the gaps are and what to fix first, and ends with a maturity scorecard.',
    },
    {
      question: 'Where should a biopharma L&D team start with AI?',
      answer:
        'With the AI Strategy & Roadmap Workshop. It is a half day with your leadership team to agree priorities and use cases, it ends with a 12-month AI roadmap, and it is the lowest-risk place to start.',
    },
    {
      question: 'Can you help us choose between AI vendors?',
      answer:
        'Yes. The Learning Technology & GenAI Assessment checks vendors, compliance risk and integration, so the buying decision holds up with IT, Legal and Compliance.',
    },
    {
      question: 'Does the governance work cover MLR and FDA guidance?',
      answer:
        'Yes. The AI Governance & Compliance Framework sets rules, monitoring and incident playbooks for AI-generated content, aligned to MLR review and FDA guidance.',
    },
    {
      question: 'Can we test an idea before committing to it?',
      answer:
        'Yes. The Lab runs structured AI experiments with biopharma commercial teams that take six to ten weeks and end with a funded roadmap or a defensible decision not to invest.',
      link: { label: 'See how The Lab works', page: 'proxalab' },
    },
  ],

  literacy: [
    {
      question: 'What is the AI Literacy Program?',
      answer:
        'It is role-based AI training for biopharma commercial organizations. It gives people the judgment to use AI well (where it helps, where it fails and where human judgment comes in) before the tools arrive.',
    },
    {
      question: 'Which roles does it cover?',
      answer:
        'There are six tracks: AI fundamentals for all roles, AI in a regulated world for medical and regulatory teams, AI for content for L&D and marketing, AI in field conversations for commercial and sales, AI and performance data for managers, and an AI-ready culture for leadership.',
    },
    {
      question: 'How long does it take?',
      answer: 'Six weeks from kickoff to certification.',
    },
    {
      question: 'Which LMS does it run on?',
      answer: 'Any LMS. The program can be delivered through InsiteX, your own learning management system, or UMU.com, the delivery partner.',
      link: { label: 'See InsiteX LMS', page: 'insitex' },
    },
    {
      question: 'Why teach AI literacy before rolling out tools?',
      answer:
        'Because people adopt what they understand. Teams that know what AI does, and where it fails, can check its work and put it to use from the first day the tools arrive.',
      link: { label: 'Read about AI readiness', page: 'article', slug: 'ready-for-what-ai-readiness' },
    },
  ],

  insitex: [
    { question: 'What is InsiteX LMS?', answer: INSITEX.description },
    {
      question: 'Which content standards does InsiteX support?',
      answer: 'SCORM, AICC and PMRC, out of the box. Existing content libraries can be brought in without a migration project.',
    },
    {
      question: 'Does InsiteX integrate with Veeva?',
      answer: 'Yes. InsiteX has a native two-way integration with Veeva PromoMats and Vault, and content status syncs automatically in both directions.',
    },
    {
      question: 'Does InsiteX support single sign-on?',
      answer: 'Yes, through SAML 2.0 and OIDC, with role-based permissions for L&D, content, compliance and IT teams.',
    },
    {
      question: 'How long are training records kept?',
      answer: 'Ten years, in immutable SHA-256 audit logs that are ready for regulatory inspection.',
    },
    {
      question: 'Can we add AI later?',
      answer:
        'Yes. When your organization is ready, Forge, Cue and Stage layer on top of InsiteX. Your learners, content and audit trail carry forward, with no migration.',
      link: { label: 'See the AI platform', page: 'platform' },
    },
  ],

  content: [
    {
      question: 'What does Proxa Labs content development cover?',
      answer:
        'Training content for biopharma field teams, built for MLR review. It can be created with AI in Forge, designed by experienced commercial learning practitioners, or a mix of both.',
    },
    {
      question: 'When should content be AI-powered, and when human-led?',
      answer:
        'Forge suits foundational modules on a tight timeline. Human-led design suits high-stakes, nuanced field conversations. Most launches use both.',
      link: { label: 'See Proxa Forge', page: 'platform', hash: 'forge' },
    },
    {
      question: 'How fast is a first draft?',
      answer: 'With Forge, hours. AI agents write the draft from your source documents and cite every claim, then practitioners validate it before it goes to MLR.',
    },
    {
      question: 'Who approves the content?',
      answer:
        'Your own medical, legal and regulatory reviewers. Proxa Labs delivers content that is ready to route through MLR, and drafts made in Forge cite every claim to its source.',
    },
    {
      question: 'Which therapeutic areas do you work in?',
      answer:
        'Oncology, hematology, immunology, cardiology, endocrinology, neurology, rare disease, vaccines, anti-infectives and respiratory.',
    },
  ],

  proxalab: [
    {
      question: 'What is The Lab?',
      answer:
        'The Lab is where Proxa Labs runs structured AI experiments with biopharma commercial teams, so that an AI idea is proven on a small scale before anyone pays to roll it out.',
    },
    {
      question: 'How long does an AI experiment take?',
      answer:
        'Six to ten weeks, in four phases: define the use case, design the experiment, measure what matters, and build the business case.',
    },
    {
      question: 'What do we have at the end?',
      answer:
        'A funded AI roadmap, or a defensible decision not to invest. Along the way you get a validated use case statement, an experiment design, a baseline and measurement plan, and a business case ready for your chief commercial officer.',
    },
    {
      question: 'Why do AI pilots fail in pharma?',
      answer:
        'Three patterns come up most: the use case is too broad, the pilot is built to pass a demo rather than prove something under real constraints, and there is no business case in terms leadership funds.',
      link: { label: 'Start with an advisory diagnosis', page: 'advisory' },
    },
  ],
}

/**
 * The questions for a fixed page, or an empty list.
 * @param {string} pageId
 * @returns {{ question: string, answer: string, link?: { label: string, page: string, slug?: string, hash?: string } }[]}
 */
export const faqsFor = (pageId) => FAQS[pageId] || []
