// Puts the articles in src/content/articles into the CMS, and adds their questions and
// further reading to the three articles that were already published.
//
//   npx payload run scripts/publish-articles.ts
//
// deploy.sh runs it once per server. It only ever adds: an article whose address is taken
// (also by a draft or one in the trash) is skipped, and so is a published article that
// already has questions or has unpublished changes. Nothing an editor wrote is replaced.

import config from '@payload-config'
import { randomBytes } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { getPayload } from 'payload'

import { ADDITIONS, ARTICLES, PUBLISHED_ON, articleBody, endMatter } from '../src/content/articles/index.js'
import { COMPANY } from '../src/content/company.js'
import { bodyToLexical, htmlToLexical } from '../src/lib/lexical.js'
import { SITE_NAME } from '../src/lib/site.js'

const payload = await getPayload({ config })
// There is no Next.js request to revalidate from; the build or the page timer picks it up.
const context = { disableRevalidate: true }
const id = () => randomBytes(12).toString('hex')

async function findOrCreate(collection: 'categories' | 'authors', field: 'title' | 'name', value: string, extra = {}): Promise<number> {
  const { docs } = await payload.find({ collection, where: { [field]: { equals: value } }, limit: 1, pagination: false })
  return docs[0]?.id ?? (await payload.create({ collection, data: { [field]: value, ...extra } as never, context })).id
}

async function upload({ src, alt }: { src: string; alt: string }): Promise<number> {
  const name = path.basename(src)
  const { docs } = await payload.find({ collection: 'media', where: { filename: { equals: name } }, limit: 1, pagination: false })
  if (docs[0]) return docs[0].id
  const data = await readFile(path.join(process.cwd(), 'public', src))
  return (await payload.create({ collection: 'media', data: { alt }, file: { data, mimetype: 'image/jpeg', name, size: data.length }, context })).id
}

/** The newest version of a post (a draft included), wherever it is. */
const findPost = async (slug: string) =>
  (await payload.find({ collection: 'posts', where: { slug: { equals: slug } }, limit: 1, pagination: false, draft: true, trash: true, depth: 0 })).docs[0]

// The blog shows the last one created first when dates are equal, so the first goes in last.
for (const a of [...ARTICLES].reverse()) {
  if (await findPost(a.slug)) {
    console.log(`= ${a.slug} (already there)`)
    continue
  }
  await payload.create({
    collection: 'posts',
    data: {
      title: a.title,
      slug: a.slug,
      _status: 'published',
      category: await findOrCreate('categories', 'title', a.category),
      author: await findOrCreate('authors', 'name', SITE_NAME, { bio: COMPANY.description }),
      publishedDate: PUBLISHED_ON,
      summary: htmlToLexical(a.summary),
      heroImage: await upload(a.image),
      showHero: true,
      content: bodyToLexical(articleBody(a), { id }),
      meta: { title: 'metaTitle' in a ? a.metaTitle : undefined, description: a.description },
    } as never,
    context,
  })
  console.log(`+ ${a.slug}`)
}

type Node = { type: string; fields?: { blockType?: string } }
for (const [slug, extra] of Object.entries(ADDITIONS)) {
  const post = await findPost(slug)
  const root = post?.content?.root as { children: Node[] } | undefined
  const skip = !post || !root || post.deletedAt ? 'not found' : post._status !== 'published' ? 'has unpublished changes' : root.children.some((n) => n.fields?.blockType === 'faq') ? 'already has questions' : ''
  if (skip) {
    console.log(`= ${slug} (${skip})`)
    continue
  }
  const added = bodyToLexical(endMatter(extra), { id }).root.children
  await payload.update({ collection: 'posts', id: post.id, data: { content: { root: { ...root, children: [...root!.children, ...added] } } } as never, context })
  console.log(`~ ${slug}: questions and further reading added`)
}
process.exit(0)
