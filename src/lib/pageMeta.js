// Default title, description and indexing rule for each fixed route. The CMS can
// override title/description/image per page; these are the fallbacks.

export const PAGE_TITLES = {
  home: "Proxa Labs · AI-First Commercial Learning for Biopharma",
  platform: "AI Platform · Forge, Cue, Stage & Trace · Proxa Labs",
  advisory: "AI Advisory for Biopharma L&D · Proxa Labs",
  literacy: "AI Literacy Program for Biopharma Teams · Proxa Labs",
  insitex: "InsiteX LMS · Learning Management for Biopharma · Proxa Labs",
  content: "Content Development · MLR-Ready Pharma Training · Proxa Labs",
  proxalab: "The Lab · Structured AI Experiments for Biopharma · Proxa Labs",
  about: "About Proxa Labs · Innovation-Led Biopharma L&D",
  news: "Announcements · Latest from Proxa Labs",
  newsletter: "Newsletter · Stay Ahead of AI in Biopharma · Proxa Labs",
  contact: "Contact Proxa Labs · Start a Conversation",
  futureproof: "Future-Proof Your Organization · Proxa Labs",
  innovation: "Proxa Labs Innovation Collective",
  blog: "Blog · AI and Commercial Readiness in Biopharma · Proxa Labs",
  newsHub: "News · Releases and Company Updates · Proxa Labs",
  caseStudies: "Case Studies · Biopharma Commercial Teams · Proxa Labs",
  videos: "Videos · AI in Biopharma Commercial Learning · Proxa Labs",
  search: "Search · Proxa Labs",
  notfound: "Page not found · Proxa Labs",
};

export const PAGE_DESCRIPTIONS = {
  home: "Proxa Labs helps biopharma commercial learning teams put AI to work: advisory services, an AI training platform, the InsiteX LMS and structured experiments.",
  platform: "A closed-loop AI platform for biopharma sales training: Forge builds content, Cue delivers adaptive learning, Stage runs AI roleplay, Trace proves competency.",
  advisory: "AI strategy, readiness assessments, governance frameworks and org design for biopharma commercial L&D. Six fixed-scope engagements, starting with a diagnosis.",
  literacy: "Role-based AI literacy training for biopharma commercial teams. Six tracks, six weeks from kickoff to certification, delivered on any LMS.",
  insitex: "An enterprise LMS built for biopharma: SCORM, AICC and PMRC compliance, Veeva integration, credentialing and 10-year audit trails. Ready for AI when you are.",
  content: "Pharma training content built for MLR review: drafted by AI in Forge with every claim cited, or designed by experienced commercial practitioners.",
  proxalab: "Structured AI experiments for biopharma commercial teams. Define the use case, measure what matters and leave with a business case in six to ten weeks.",
  about: "Proxa Labs brings 25 years of biopharma commercial learning expertise to AI implementation. Innovation-led, compliance by design.",
  news: "Announcements, partnerships, product updates, and research milestones from Proxa Labs and The Lab.",
  newsletter: "Frameworks, research, and field notes from Proxa Labs' practitioners. Sent when there's something worth saying.",
  contact: "Start a conversation with Proxa Labs. Ready to talk, want to learn first, or just exploring — we'll meet you where you are.",
  futureproof: "An executive brief from Proxa Labs on building durable AI capability across biopharma commercial organizations.",
  innovation: "An invitation-only working session for commercial L&D leaders in life sciences on the state of AI. By invitation only.",
  blog: "Field notes and frameworks from Proxa Labs on commercial readiness, AI evidence, and closing the gap between training and a field that can perform.",
  newsHub: "Product releases, company announcements, and research milestones from Proxa Labs and The Lab.",
  caseStudies: "Real biopharma commercial teams, real results — the challenge, what Proxa Labs did, and the outcomes.",
  videos: "Short, practical videos on AI in biopharma commercial learning — strategy, evidence, and the field.",
  search: "Search Proxa Labs.",
  notfound: "The page you're looking for doesn't exist or has moved.",
};

// Campaign, placeholder and private pages that must not be indexed.
export const NOINDEX_PAGES = new Set(["futureproof", "innovation", "notfound", "search"]);

// The day each page's built-in copy last changed, for the sitemap and structured data. Move
// a page's date when you change what it says (not for design or code changes): search engines
// stop trusting dates that move when nothing did. A later edit in the CMS wins.
export const COPY_UPDATED = {
  home: "2026-12-13",
  platform: "2026-12-13",
  advisory: "2026-12-13",
  literacy: "2026-12-13",
  insitex: "2026-12-13",
  content: "2026-12-13",
  proxalab: "2026-12-13",
  about: "2026-11-21",
  news: "2026-11-21",
  newsletter: "2026-11-21",
  contact: "2026-11-17",
};
