import type { MetadataRoute } from 'next'

import { getIndexable } from '@/lib/data/listing'
import { SITE_URL } from '@/lib/site'

// Built from the CMS, so a published post is in the sitemap straight away (the
// publish hook refreshes this route); the timer is a backstop.
export const revalidate = 300

const absolute = (path: string) => (/^https?:\/\//.test(path) ? path : SITE_URL + path)

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { fixed, authors, posts, caseStudies, pages } = await getIndexable()
  const entry = ({ path, updatedAt, image }: { path: string; updatedAt?: string; image?: string }) => ({
    url: absolute(path),
    ...(updatedAt ? { lastModified: new Date(updatedAt) } : {}),
    ...(image ? { images: [absolute(image)] } : {}),
  })
  return [...fixed, ...authors, ...posts, ...caseStudies, ...pages].map(entry)
}
