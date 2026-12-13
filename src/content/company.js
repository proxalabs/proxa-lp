// Facts about the company and its products, in one place. They feed the structured data
// search engines read (lib/jsonLd.js), the files AI assistants read (lib/llms.js) and the
// answers in content/faqs.js, so all of them always say the same thing.
//
// Only what the site already says in public belongs here: search engines and AI assistants
// repeat these lines as facts. No client quotes and no superlatives.

export const COMPANY = {
  legalName: 'Proxa Labs LLC',
  description:
    'Proxa Labs is an AI-native commercial learning company for the biopharma industry. It helps commercial learning and development teams put AI to work through advisory services, an AI platform (Forge, Cue, Stage and Trace), the InsiteX learning management system and structured experiments.',
  // Several unrelated companies are called Proxa; this tells them apart.
  disambiguation: 'Biopharma commercial learning and AI company headquartered in Newark, Delaware',
  address: {
    streetAddress: '591 Collaboration Way, Suite 613',
    addressLocality: 'Newark',
    addressRegion: 'DE',
    postalCode: '19713',
    addressCountry: 'US',
  },
  founder: {
    name: 'John Royer',
    jobTitle: 'Founder and Managing Partner',
    award: 'Vanguard Award for Best Corporate Learning Program',
  },
  topics: [
    'Intelligent Commercial Readiness',
    'Biopharma commercial learning and development',
    'AI readiness',
    'AI literacy',
    'AI governance',
    'Pharmaceutical sales training',
    'AI roleplay for sales representatives',
    'Medical, legal and regulatory (MLR) review',
    'Learning management systems',
  ],
  // Official pages about the company on other sites (LinkedIn, directories). Search engines
  // use them to confirm who the company is; add the full address of each profile here, once
  // someone has checked that it is the company's own and up to date.
  /** @type {string[]} */
  profiles: [],
}

// The definition Proxa Labs published in "The Readiness Gap".
export const ICR_DEFINITION =
  "Intelligent Commercial Readiness (ICR) is the discipline of ensuring a commercial organization's people are demonstrably capable of executing the business strategy, measured continuously and backed by evidence."

// In the order of the loop. `id` is also the product's anchor on the Platform page.
export const PRODUCTS = [
  {
    id: 'forge',
    name: 'Proxa Forge',
    category: 'AI content creation',
    description:
      'Proxa Forge is AI content creation for biopharma training. AI agents turn your prescribing information, clinical study reports and brand assets into a first draft in hours, cite every claim to its source, and prepare the material for MLR review.',
  },
  {
    id: 'cue',
    name: 'Proxa Cue',
    category: 'Adaptive learning',
    description:
      'Proxa Cue is adaptive learning for commercial teams. It maps each person to the competency framework for their role, finds the gaps, and adjusts their learning path to close them before they reach the field.',
  },
  {
    id: 'stage',
    name: 'Proxa Stage',
    category: 'AI roleplay and assessment',
    description:
      'Proxa Stage is AI roleplay for pharma sales reps. A rep holds a live conversation with an AI physician and gets a behavioral scorecard, while compliance monitoring flags off-label language and unsupported claims as they happen.',
  },
  {
    id: 'trace',
    name: 'Proxa Trace',
    category: 'Competency evidence and certification',
    description:
      'Proxa Trace is the record of who is ready and why. Certification is earned by demonstrated competency rather than attendance, every record is tied to the behavior behind it, and records are kept for 10 years.',
  },
]

export const INSITEX = {
  id: 'insitex',
  name: 'InsiteX LMS',
  category: 'Learning management system',
  description:
    'InsiteX is a learning management system built for biopharma. It supports SCORM, AICC and PMRC, integrates with Veeva PromoMats and Vault, tracks credentials with 10-year audit trails, and is the foundation the AI platform builds on.',
}
