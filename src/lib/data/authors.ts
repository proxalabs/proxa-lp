import { cache } from 'react'

import { slugify } from '@/fields/slugRules'

import { getPayloadClient, mediaUrl, readOptions } from './payload'
import { getPosts, type ArticleCard } from './posts'

export type AuthorProfile = {
  slug: string
  name: string
  role: string
  bio: string
  headshot: string
  links: string[]
  updatedAt: string
  articles: ArticleCard[]
}

/**
 * Everyone who has a published, listed article under their name, with those articles. An
 * author's address comes from their name: "John Royer" → /authors/john-royer.
 */
export const getAuthors = cache(async (): Promise<AuthorProfile[]> => {
  const payload = await getPayloadClient()
  const [posts, { docs }] = await Promise.all([
    getPosts(),
    payload.find({ collection: 'authors', depth: 1, limit: 1000, pagination: false, ...(await readOptions()) }),
  ])
  return docs
    .map((a) => ({
      slug: slugify(a.name),
      name: a.name,
      role: a.title || '',
      bio: a.bio || '',
      headshot: mediaUrl(a.headshot, 'thumbnail'),
      links: [a.linkedin, a.website].filter((url): url is string => /^https?:\/\//.test(url || '')),
      updatedAt: a.updatedAt,
      articles: posts.filter((p) => p.author.name === a.name && !p.hideAuthor && !p.noindex),
    }))
    .filter((a) => a.slug && a.articles.length > 0)
})

export const getAuthor = async (slug: string): Promise<AuthorProfile | null> =>
  (await getAuthors()).find((a) => a.slug === slug) || null
