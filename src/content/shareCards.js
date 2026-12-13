// The picture shown when a page is shared (LinkedIn, Slack, WhatsApp) or previewed by an AI
// assistant: one 1200x630 card per page, in public/og. `line` is the sentence on the card;
// the part between asterisks is set in orange. After a change here, run
// `node scripts/make-og-image.mjs` to make the files again. An image chosen in the CMS wins.
export const SHARE_CARDS = {
  home: { label: 'Proxa Labs', line: 'The AI commercial learning partner *built for biopharma.*' },
  platform: { label: 'AI Platform', line: 'Forge, Cue, Stage and Trace. *One closed loop.*' },
  advisory: { label: 'Advisory', line: 'Most vendors lead with a demo. *We lead with a diagnosis.*' },
  literacy: { label: 'AI Literacy Program', line: 'Your team can’t use AI *it doesn’t trust.*' },
  insitex: { label: 'InsiteX LMS', line: 'The LMS that becomes *the AI foundation.*' },
  content: { label: 'Content Development', line: 'MLR-compliant content. *Built for field readiness.*' },
  proxalab: { label: 'The Lab', line: 'Prove it *before you scale it.*' },
  about: { label: 'About Proxa Labs', line: 'Built by someone who’s *been in your seat.*' },
  news: { label: 'Announcements', line: 'What’s new *at Proxa Labs.*' },
  newsletter: { label: 'Newsletter', line: 'Stay ahead of AI in *biopharma commercial learning.*' },
  contact: { label: 'Contact', line: 'The first conversation is *always diagnostic.*' },
  blog: { label: 'Blog', line: 'Perspectives on *commercial readiness.*' },
  newsHub: { label: 'News', line: 'The latest *from Proxa Labs.*' },
  caseStudies: { label: 'Case studies', line: 'Proof *in the field.*' },
  videos: { label: 'Videos', line: 'Watch *and learn.*' },
}

export const CARD_SIZE = { width: 1200, height: 630 }

/** The share card of a fixed page, or null for pages that have none. */
export const shareCardFor = (pageId) => (SHARE_CARDS[pageId] ? `/og/${pageId}.jpg` : null)
