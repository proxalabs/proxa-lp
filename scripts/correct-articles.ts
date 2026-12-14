// Corrects articles that are already in the CMS: the Walmart figure in "Ready for What?", and
// the header drawings of the Proxa Labs articles, which ran into their titles.
//
//   NODE_ENV=production npx payload run scripts/correct-articles.ts
//
// deploy.sh runs it once per server. It changes that one sentence and those five files, and
// leaves alone an article with unpublished changes.

import config from '@payload-config'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { getPayload } from 'payload'

import { ARTICLES } from '../src/content/articles/index.js'

const SLUG = 'ready-for-what-ai-readiness'
const WRONG = 'Walmart is putting its entire associate base, more than two million people, through AI training.'
// https://fortune.com/2026/02/19/walmart-trillion-dollar-retail-gaint-artificial-intelligence-training-google-partnership-invest-in-workers-not-replace-tech-changing-jobs/
const RIGHT = 'Walmart is offering AI training to all of its U.S. and Canadian employees, about 1.6 million people.'

const payload = await getPayload({ config })
// There is no Next.js request to revalidate from; the build picks the changes up.
const context = { disableRevalidate: true }

const post = (await payload.find({ collection: 'posts', where: { slug: { equals: SLUG } }, limit: 1, pagination: false, draft: true, depth: 0 })).docs[0]
const before = JSON.stringify(post?.content ?? null)
if (post?._status !== 'published' || !before.includes(WRONG)) {
  console.log(`= ${SLUG} (${!post ? 'not found' : post._status !== 'published' ? 'has unpublished changes' : 'sentence not found'})`)
} else {
  await payload.update({ collection: 'posts', id: post.id, data: { content: JSON.parse(before.replace(WRONG, RIGHT)) }, context })
  console.log(`~ ${SLUG}: Walmart figure corrected`)
}

for (const { image } of ARTICLES) {
  const name = path.basename(image.src)
  const data = await readFile(path.join(process.cwd(), 'public', image.src))
  const media = (await payload.find({ collection: 'media', where: { filename: { equals: name } }, limit: 1, pagination: false })).docs[0]
  if (!media || media.filesize === data.length) {
    console.log(`= ${name} (${media ? 'already current' : 'not found'})`)
    continue
  }
  // Same file name, so the pages that are live during the build keep their picture.
  await payload.update({ collection: 'media', id: media.id, data: {}, file: { data, mimetype: 'image/jpeg', name, size: data.length }, overwriteExistingFiles: true, context })
  console.log(`~ ${name}: replaced`)
}
process.exit(0)
