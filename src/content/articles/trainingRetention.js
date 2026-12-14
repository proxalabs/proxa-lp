import { SOURCES as S, cite, h2, h3, ol, p, takeaways, to } from './sources.js'

export const trainingRetention = {
  slug: 'why-sales-training-fades-research',
  title: 'Why Sales Training Fades, and What the Research Says to Do About It',
  metaTitle: 'Why Sales Training Fades: What the Research Says',
  description: 'Unused skills fade within months, and confidence is a poor guide. What five studies say about retention, spacing and practice, and how far they apply to reps.',
  category: 'Research',
  image: { src: '/assets/blog/research-training-retention.jpg', alt: 'A gray line that spikes and falls again and again, and an orange line that climbs and holds' },
  summary: 'Skills that are not used fade, and research gives rough timings: in one large review, half of the accuracy gained in training was gone after about six and a half months without use. Spaced review, recall tests and realistic practice slow the loss. None of these studies tested pharma reps, so measure your own.',
  body: [
    p('Most commercial training leaders have seen it happen. A launch program goes well, the role-plays are sharp, and a few months later the field sounds different. The pattern has been studied for more than a century. The research is useful, as long as you are clear about what each study tested.'),

    h2('How fast do skills fade?'),
    p(`The best recent answer comes from a ${cite(S.decay, '2025 review in Psychological Bulletin')} that combined 1,344 results from 457 reports. Without use, half of the improvement gained in training was lost after about 6.5 months where the measure was accuracy, and about 13 months where it was speed.`),
    p('Two cautions. The review covered procedural skills with a physical component, which a sales conversation is not. And it measured skills people had stopped using, while reps talk to customers every week. What fades fastest in the field is probably what rarely comes up: the hard payer question, or the safety point nobody asked about for three months.'),

    h3('What about the forgetting curve?'),
    p(`You will often see exact percentages attached to Ebbinghaus’ forgetting curve from the 1880s. The curve is real, and ${cite(S.forgetting, 'a 2015 study replicated it')}. But that replication followed one person who spent 70 hours learning and relearning lists. It supports the shape, a steep drop and then a slower one. It cannot tell you what share of a product message a rep will forget by Friday.`),

    h2('What slows the loss?'),
    h3('Review, spaced out'),
    p(`In ${cite(S.spacing, 'a study of more than 1,350 people')}, the timing of a review changed how much people remembered up to a year later. The best gap grew with the time they needed to remember. For a test one year away, the best gap was about 5% to 10% of that year, which works out to a review roughly three to five weeks after the first session. The study used facts, so it fits product knowledge better than conversation skills.`),
    h3('Recall, not rereading'),
    p(`In ${cite(S.testing, 'two experiments with students')}, taking recall tests led to much better memory after two days and after a week than rereading did. There was a second finding that matters more to a training leader: rereading made people more confident that they would remember, even though they remembered less. If your evidence of readiness is how confident reps say they feel, it may point the wrong way.`),
    h3('Practice that looks like the job'),
    p(`A ${cite(S.simulation, 'meta-analysis of 14 studies')} in medical education found that simulation with deliberate practice beat traditional clinical education on specific clinical skills. Deliberate practice means working on a defined weakness, with feedback, and trying again. It is the closest research we have found to a scored sales conversation, and it is still about clinicians.`),

    h2('What has not been shown'),
    p('None of these studies followed pharma sales reps into the field, and none of them linked training to prescriptions or market access. Anyone who quotes them as proof of a sales result is going further than the evidence. They are a good basis for how to design a program, and for deciding what to measure in your own.'),

    h2('What to do with this'),
    ol(
      'Pick the four or five skills that matter for the launch, including the ones that rarely come up.',
      'Plan a short review three to five weeks after the main session, not only at the next national meeting.',
      'Make that review a recall task. Ask reps to answer the objection without the slide in front of them.',
      'Score a realistic conversation at regular intervals with the same standard each time, so a change in the score means a change in the skill.',
      'Aim practice at the person and the skill that slipped, instead of repeating the course for everyone.',
    ),
    p(`After a few rounds you will have something no study can give you: how fast these skills fade in your own field force. ${to('/blog/how-intelligent-commercial-readiness-works', 'How Intelligent Commercial Readiness Works')} describes running that cycle every quarter, and ${to('/blog/the-readiness-gap', 'The Readiness Gap')} explains why completion rates cannot show it.`),
    takeaways(
      'In a large review, half of the accuracy gained in training was gone after about 6.5 months without use.',
      'For a one-year goal, review after roughly three to five weeks.',
      'Recall builds memory. Rereading builds confidence.',
      'None of this was tested on pharma reps, so measure your own field force.',
    ),
  ],
  faqs: [
    { q: 'How quickly do people forget sales training?', a: 'There is no reliable single figure for sales training. A 2025 review of 457 reports on procedural skills found that half of the accuracy gained in training was lost after about 6.5 months without use. Skills that reps use every week should last longer than ones that rarely come up.' },
    { q: 'Is the forgetting curve real?', a: 'Yes, the shape is. A 2015 study replicated it: memory drops steeply at first and then more slowly. That study followed one person learning lists, so the exact percentages often quoted from it should not be applied to sales training.' },
    { q: 'When should reps get a refresher after launch training?', a: 'For knowledge that has to last a year, one large study suggests a first review roughly three to five weeks after the initial session. It tested facts, so use it as a starting point and adjust it to what your own assessments show.' },
    { q: 'Does feeling confident mean a rep is ready?', a: 'No. In one study, students who reread a text felt more confident about remembering it than students who were tested, and then remembered less. Observe what a rep can do before relying on how ready they feel.' },
    { q: 'Does roleplay improve sales performance?', a: 'The strongest related evidence is from medicine, where simulation with deliberate practice beat traditional clinical education on specific skills. Those studies did not measure sales results, so treat a link to sales as something to test in your own organization.' },
  ],
  sources: [S.decay, S.forgetting, S.spacing, S.testing, S.simulation],
}
