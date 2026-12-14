import { SOURCES as S, cite, h2, ol, p, takeaways, to, ul } from './sources.js'

export const euAiAct = {
  slug: 'eu-ai-act-biopharma-commercial-teams',
  title: 'What the EU AI Act Asks of Biopharma Commercial Teams After the 2026 Changes',
  metaTitle: 'EU AI Act for Biopharma Commercial Teams: 2026 Changes',
  description: 'The EU softened its AI literacy duty in July 2026 and moved the high-risk date to December 2027. What applies to biopharma commercial teams now.',
  category: 'Research',
  image: { src: '/assets/blog/research-eu-ai-act.jpg', alt: 'A ring of twelve dots around a document, with one line of the document marked in orange' },
  summary: 'Three parts of the EU AI Act matter most to commercial learning teams. You must take measures to support AI literacy, a duty that was reworded in July 2026. You may not use AI to infer emotions at work, with narrow exceptions. And AI that evaluates workers faces high-risk rules from December 2, 2027.',
  body: [
    p(`Much of what is written about the EU AI Act describes the 2024 text. That text was changed by ${cite(S.aiOmnibus, 'Regulation (EU) 2026/1744')}, published on July 24, 2026 and in force since July 27. Two of the changes affect teams that train people on AI or assess people with it.`),

    h2('Does it apply to a company outside the EU?'),
    p(`It can. The ${cite(S.aiAct, 'AI Act')} covers companies that use AI and are located in the EU. It also covers companies elsewhere when the output of the AI system is used in the EU. A U.S. company that scores its European reps with AI should ask counsel about that second case.`),

    h2('What changed about AI literacy?'),
    p('The duty is still there, and it is softer.'),
    ul(
      '<strong>Before:</strong> companies had to take measures “to ensure, to their best extent, a sufficient level of AI literacy” among staff who work with AI.',
      '<strong>Now:</strong> companies “shall take measures to support the development of AI literacy”. The new text adds that this does not require them to guarantee any specific level of literacy for any individual.',
    ),
    p('It still covers your own staff and “other persons dealing with the operation and use of AI systems on their behalf”. In a commercial organization that wording could reach contract sales teams and agencies. The measures should take into account people’s knowledge and experience, and the context in which the AI is used. A single course for everyone is hard to square with that.'),

    h2('Can you use AI that reads emotion?'),
    p(`In most cases, not at work. The Act bans AI that infers people’s emotions in the workplace, except for medical or safety reasons. The ${cite(S.aiGuidelines, 'Commission’s guidelines')} add a narrow opening for training: it is allowed if used only for personal training, if the results are not shared with the people responsible for HR, and if they cannot affect the person’s assessment or promotion.`),
    p('The ban is about emotions inferred from biometric data, such as a voice or a face. Analyzing the words in a transcript is a different matter. If you use AI roleplay or call coaching with European reps, ask the vendor which of the two it does.'),

    h2('When do the high-risk rules start?'),
    p('AI used to make decisions about promotion or termination, or to monitor and evaluate the performance of workers, is on the Act’s high-risk list. The main duties for that list were due on August 2, 2026. They now start on December 2, 2027. A tool that certifies reps, or ranks them for their managers, could fall into this group depending on how you use it.'),

    h2('What should a commercial learning team do now?'),
    ol(
      'List the AI tools your commercial teams use, including features inside software you already had.',
      'For each tool, write down who uses it, for what, and whether it scores or ranks people.',
      'Ask vendors in writing whether the tool infers emotion from voice or video, and turn that off for European reps unless counsel agrees.',
      'Give each role training that fits what it does with AI. A rep, a content developer and a district manager need different things.',
      'Keep a record of what you did and why. The law asks for measures, so be able to show them.',
      'Mark December 2, 2027 in the plan for any tool that evaluates people.',
    ),
    p(`If you are outside the EU, NIST’s ${cite(S.nistGenAi, 'generative AI profile')} covers many of the same risks and is voluntary. Our ${to('/ai-literacy', 'AI Literacy Program')} has six role-based tracks, and ${to('/blog/ready-for-what-ai-readiness', 'Ready for What?')} explains why literacy comes before tools.`),
    takeaways(
      'AI literacy is still a legal duty in the EU, but since July 2026 it asks for supporting measures, not a guaranteed level.',
      'AI that infers emotion at work is banned, with a narrow exception for personal training.',
      'High-risk rules for AI that evaluates workers start on December 2, 2027.',
      'Companies outside the EU can be covered when the output is used in the EU.',
    ),
    p('This article is general information as of December 14, 2026, not legal advice. Check the current text and ask your own counsel.'),
  ],
  faqs: [
    { q: 'Is AI literacy training mandatory under the EU AI Act?', a: 'Companies that provide or use AI systems must take measures to support the AI literacy of their staff and others who use AI on their behalf. Since July 2026, the law says this does not require them to guarantee any specific level of literacy for any individual.' },
    { q: 'When do the EU AI Act’s high-risk rules apply to employee evaluation tools?', a: 'From December 2, 2027. The original date was August 2, 2026, and Regulation (EU) 2026/1744 moved it. The group includes AI used to monitor and evaluate the performance of workers.' },
    { q: 'Does the EU AI Act ban emotion recognition in sales training?', a: 'It bans AI that infers emotions at work from biometric data, except for medical or safety reasons. Commission guidelines allow it for personal training only if results are not shared with HR and cannot affect assessment or promotion.' },
    { q: 'Does the EU AI Act apply to U.S. pharma companies?', a: 'It can. The Act covers companies outside the EU when the output of their AI system is used in the EU. A U.S. company using AI to assess reps in Europe should take legal advice on how it applies.' },
  ],
  sources: [S.aiOmnibus, S.aiAct, S.aiGuidelines, S.nistGenAi],
}
