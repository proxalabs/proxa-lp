import { SOURCES as S, cite, h2, h3, ol, p, takeaways, to } from './sources.js'

export const aiRoleplayGuide = {
  slug: 'how-to-choose-ai-roleplay-pharma-sales-reps',
  title: 'How to Choose an AI Roleplay Platform for Pharma Sales Reps',
  metaTitle: 'How to Choose AI Roleplay for Pharma Sales Reps',
  description: 'Six questions to ask before you buy AI roleplay for pharma reps: approved content, scores you can check, EU emotion-recognition rules and a fair pilot.',
  category: 'Buyer Guide',
  image: { src: '/assets/blog/guide-ai-roleplay.jpg', alt: 'Two overlapping speech bubbles with an orange sound wave running between them' },
  summary: 'Choose AI roleplay on four things: whether the conversation stays inside your approved materials, whether a person can check the scores, whether a low score leads to the right practice, and whether you may lawfully use it the way you plan to in every country where you have reps.',
  body: [
    p('An AI roleplay platform lets a rep hold a conversation with a simulated physician or payer, then scores how they handled it. Every product demos well. The differences that matter in pharma show up later, when a reviewer asks where a line came from or a rep disputes a score.'),
    p('Proxa Labs makes one of these products, Proxa Stage. We have kept this guide to questions you can put to any vendor, including us.'),

    h2('Does roleplay practice work?'),
    p(`The closest strong evidence comes from medicine. A ${cite(S.simulation, 'meta-analysis of 14 studies')} compared simulation combined with deliberate practice against traditional clinical education. Simulation came out ahead, with an overall effect size of 0.71. Those studies tested clinical skills, not sales calls, and the authors note that 14 is a small number. Read it as a good reason to run a pilot, not as a result you can promise.`),
    p(`Being tested also helps people remember. In ${cite(S.testing, 'two experiments')}, students who took recall tests on a text remembered much more of it after two days and after a week than students who reread it. A scored conversation asks for the same kind of recall.`),

    h2('Six questions to ask any vendor'),
    h3('1. Where do the simulated physician’s lines come from?'),
    p(`Ask the vendor to load one of your products and show you the source behind each clinical statement. Then have the physician raise an off-label use and watch how the rep’s answer is scored. FDA’s advertising rule treats a claim that a drug is safer or more effective than substantial evidence shows as ${cite(S.cfr202, 'false or misleading')}. The rule is written for advertising, but it describes a line reps have to hold in every conversation, so practice should teach them to hold it.`),
    h3('2. Can a person check the score?'),
    p(`AI scoring is useful and imperfect. In ${cite(S.llmJudge, 'a widely cited study')} of AI models judging chatbot answers, strong models agreed with human preferences more than 80% of the time, about as often as people agreed with each other. The same study found biases, including a preference for longer answers. Ask for the rubric, the words in the transcript that led to each score, and the result of comparing the AI with managers on the same recordings.`),
    h3('3. Does it read emotion from a voice or a face?'),
    p(`This one can rule a product out in Europe. The ${cite(S.aiAct, 'EU AI Act')} bans AI that infers people’s emotions at work, except for medical or safety reasons. The ${cite(S.aiGuidelines, 'European Commission’s guidelines')} allow it for personal training only if the results are not shared with the people responsible for HR and cannot affect the assessment or promotion of the person being trained. So if a tool infers emotion from a rep’s voice or face, that result should not feed a certification decision in the EU. Scoring the words a rep says is different, because the ban concerns emotions inferred from biometric data.`),
    h3('4. Could it count as high-risk AI?'),
    p(`The AI Act lists systems used to monitor and evaluate the performance of workers as high-risk. The main duties for that group now start on December 2, 2027, after ${cite(S.aiOmnibus, 'a 2026 amendment')} moved the date. If you have reps in the EU, ask the vendor which category they believe their product falls into, and why.`),
    h3('5. What happens after a low score?'),
    p('A score that stays in a dashboard changes nothing. Ask to see the whole path: a rep fails one objection, and then what do they practice, who assigns it, and when are they tested again?'),
    h3('6. Who holds the recordings?'),
    p('Ask how long recordings and transcripts are kept, who can open them, whether they are used to train anyone’s models, and how you get them out if you leave.'),

    h2('How to run a fair pilot'),
    ol(
      'Pick one launch and write down four or five things a rep must be able to do. Commercial and learning should agree on the list first.',
      'Have two or three managers score the same recordings without seeing the AI’s scores. Compare them before you trust either.',
      'Test the same reps again several weeks later. A single good score says little about what lasts.',
      'Decide before you start which result would make you stop.',
    ),
    p(`We describe how that list of capabilities gets written in ${to('/blog/how-intelligent-commercial-readiness-works', 'How Intelligent Commercial Readiness Works')}, and ${to('/the-lab', 'The Lab')} is where we run structured experiments of this kind with commercial teams.`),

    h2('Where Proxa Stage fits'),
    p(`${to('/platform#stage', 'Proxa Stage')} is AI roleplay for pharma sales reps. A rep holds a live conversation with an AI physician and gets a behavioral scorecard, while compliance monitoring flags off-label language and unsupported claims as they happen. When reps fall short on a competency, the gap goes to Proxa Forge as a brief for new content.`),
    takeaways(
      'Check where every clinical line comes from before you check how realistic the avatar looks.',
      'Compare AI scores with your own managers on the same recordings.',
      'In the EU, emotion read from a voice or face should not feed certification or HR decisions.',
      'Test reps again weeks later, because one score is a snapshot.',
    ),
    p('This guide is general information, not legal advice. Ask your own counsel how these rules apply to you.'),
  ],
  faqs: [
    { q: 'What is AI roleplay for pharma sales reps?', a: 'It is practice software in which a rep holds a conversation with a simulated physician or payer and then gets a score. The aim is to rehearse objections, clinical questions and compliant language before meeting a real customer.' },
    { q: 'What should we check first when comparing AI roleplay platforms?', a: 'Check the source of the clinical content. Ask each vendor to load one of your products, show the approved document behind every statement, and demonstrate how an off-label question is handled and scored.' },
    { q: 'Is AI scoring of sales conversations accurate?', a: 'It can be close to human judgment, but it has known biases. In one study of AI judging chatbot answers, strong models matched human preferences more than 80% of the time and also favored longer answers. Compare any tool with your own managers on the same recordings before you rely on it.' },
    { q: 'Can AI roleplay detect emotion or confidence in the EU?', a: 'The EU AI Act bans AI that infers emotions at work from biometric data such as voice or face, except for medical or safety reasons. Commission guidelines allow it for personal training only when results are not shared with HR and cannot affect assessment or promotion.' },
    { q: 'How long should a pilot of AI roleplay run?', a: 'Long enough to test the same reps twice, several weeks apart. A single session shows how a rep performs that day, and the second test shows whether the skill lasted.' },
  ],
  sources: [S.simulation, S.testing, S.cfr202, S.llmJudge, S.aiAct, S.aiGuidelines, S.aiOmnibus],
}
