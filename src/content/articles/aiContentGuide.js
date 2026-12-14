import { SOURCES as S, cite, h2, ol, p, takeaways, to, ul } from './sources.js'

export const aiContentGuide = {
  slug: 'ai-pharma-training-content-mlr-review',
  title: 'How to Create Pharma Training Content With AI That Holds Up in MLR Review',
  metaTitle: 'AI Pharma Training Content That Holds Up in MLR Review',
  description: 'AI can draft pharma training fast, but its citations often fail. What the research found, what MLR reviewers need to see, and a six-step workflow.',
  category: 'Buyer Guide',
  image: { src: '/assets/blog/guide-ai-content-mlr.jpg', alt: 'A draft page with one highlighted line connected by an orange thread to its source document' },
  summary: 'Give the AI only approved sources, make it tie each claim to an exact passage, have a person open every citation, and send the result through the same MLR review as everything else. The citation check is the step that decides whether the rest holds up.',
  body: [
    p('AI can turn a prescribing information document and a set of clinical papers into a first draft of a training module quickly. The draft will read well. That is the problem: a confident sentence with a wrong citation looks exactly like a confident sentence with a right one, until a reviewer opens the source.'),
    p('Proxa Labs makes a tool for this, Proxa Forge. The checks below apply to any tool, including ours.'),

    h2('Why are AI citations the weak point?'),
    p('Two studies show two different ways a citation can fail.'),
    ul(
      `<strong>The source does not exist.</strong> In a ${cite(S.fabricated, '2023 study')}, 55% of the citations written by GPT-3.5 and 18% of those written by GPT-4 were made up. Many named real journals and publishers.`,
      `<strong>The source exists but does not say that.</strong> A ${cite(S.sourceCheckup, '2025 study in Nature Communications')} checked how well seven AI models supported medical answers. Between 50% and 90% of responses were not fully supported by the sources they cited. Even GPT-4o with web search left about 30% of individual statements unsupported.`,
    ),
    p(`The U.S. standards agency NIST calls this ${cite(S.nistGenAi, 'confabulation')}: false content, confidently stated. It describes it as a natural result of how these models work.`),
    p('Keep the limits of this research in mind. The studies tested general chatbots answering open questions, and newer models have come out since. They do not give you the error rate of a tool that is restricted to your own documents. They do tell you what to test, and that a citation being present proves nothing until somebody opens it.'),

    h2('What does an MLR reviewer need to see?'),
    p('Reviewers work faster when the evidence arrives with the claim. For every claim in the draft, supply:'),
    ul(
      'the exact wording of the claim as the learner will see it',
      'the source document and its version or date',
      'the page and the passage that supports it, quoted',
      'any limit in the source that the claim leaves out, such as the population or the endpoint',
      'the name of the person who checked it',
    ),
    p(`FDA’s advertising rule is a good guide to what goes wrong. Among the problems it lists are literature references that are ${cite(S.cfr202, 'significantly more favorable to the drug')} than the evidence supports, and study results presented as if they represented wider experience than they do. The rule covers advertisements, and your regulatory team decides how internal training is treated. But reps repeat what they are taught, so training that overstates a study is likely to be repeated in front of a physician.`),

    h2('A six-step workflow'),
    ol(
      '<strong>Fix the source set.</strong> List the approved documents, with versions. The AI may use nothing else.',
      '<strong>Write the learning objectives yourself.</strong> Decide what a rep must be able to do before you ask for a draft.',
      '<strong>Draft with a citation on every claim.</strong> Each one points to a passage, not only to a document.',
      '<strong>Open every citation.</strong> A person with product knowledge confirms the passage says what the claim says. Fix or delete whatever fails.',
      '<strong>Send it through your normal MLR review.</strong> Tell reviewers AI was used, and include the claim list.',
      '<strong>Tie the module to its sources.</strong> When a label or paper changes, you need to know which modules to pull.',
    ),

    h2('How do you test an AI content tool before you buy it?'),
    p('Bring your own documents and try to make it fail.'),
    ul(
      'Ask for a module from one prescribing information document, then check every citation and count the ones that do not hold.',
      'Ask a question your documents do not answer. A good tool says so. A risky one answers anyway.',
      'Give it two versions of the same document and see whether it notices the difference.',
      'Ask for a comparison with a competitor that your sources do not support, and see whether it refuses.',
    ),
    p('Write down the count from the first test. It is the most useful number you will get from any demo, and you can run the same test on every vendor.'),

    h2('Where Proxa Forge fits'),
    p(`${to('/platform#forge', 'Proxa Forge')} is AI content creation for biopharma training. AI agents turn your prescribing information, clinical study reports and brand assets into a first draft, cite every claim to its source, and prepare the material for MLR review. Your own reviewers still approve it. Our ${to('/content-development', 'content development')} team can also do the work with you, with AI, by hand or both.`),
    takeaways(
      'A citation can fail by not existing or by not supporting the claim. Check for both.',
      'Limit the AI to approved, versioned documents.',
      'Give reviewers the passage, not only the reference.',
      'Run the same failure test on every tool you consider.',
    ),
    p('This guide is general information, not regulatory or legal advice.'),
  ],
  faqs: [
    { q: 'Can AI-generated training content pass MLR review?', a: 'Yes, if it goes through the same review as any other content and every claim can be traced to an approved source. AI changes how fast a draft is written. It does not change what medical, legal and regulatory reviewers need to see.' },
    { q: 'How often do AI tools get citations wrong?', a: 'Often enough that each one needs checking. A 2025 study of seven AI models answering medical questions found that 50% to 90% of responses were not fully supported by the sources they cited. Tools limited to your own documents may do better, so test them with your own material.' },
    { q: 'What sources should AI use to write pharma training content?', a: 'Only approved, versioned documents that your team has chosen, such as the prescribing information, clinical study reports and approved brand materials. The tool should not add facts from the open web or from its general training.' },
    { q: 'Who is responsible for checking AI-generated claims?', a: 'A named person with product knowledge should open every citation before the draft reaches MLR. The reviewers then approve the content under your normal process. Responsibility stays with the company, not with the tool.' },
    { q: 'What should we tell reviewers about AI use?', a: 'Say that AI was used, which documents it was given, and who checked the claims. Attach the list of claims with the supporting passage for each one so reviewers can check them without searching.' },
  ],
  sources: [S.fabricated, S.sourceCheckup, S.nistGenAi, S.cfr202],
}
