import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import JsonLd from '@/components/JsonLd'
import { getAuthor, getAuthors } from '@/lib/data/authors'
import { buildAuthorLd, buildBreadcrumbLd } from '@/lib/jsonLd'
import { buildMetadata } from '@/lib/seo'
import { SITE_NAME, SITE_URL } from '@/lib/site'
import AuthorPage from '@/views/AuthorPage'

type Props = { params: Promise<{ slug: string }> }

export const revalidate = 300

export async function generateStaticParams() {
  return (await getAuthors()).map((a) => ({ slug: a.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const author = await getAuthor((await params).slug)
  if (!author) return { title: `Author not found · ${SITE_NAME}` }
  return buildMetadata({
    title: `${author.name} · Articles and Biography · ${SITE_NAME}`,
    description: author.bio.slice(0, 157) + (author.bio.length > 157 ? '…' : '') || `Articles by ${author.name} for ${SITE_NAME}.`,
    path: `/authors/${author.slug}`,
  })
}

export default async function Page({ params }: Props) {
  const author = await getAuthor((await params).slug)
  if (!author) notFound()
  return (
    <>
      <JsonLd data={buildAuthorLd(author)} />
      <JsonLd
        data={buildBreadcrumbLd([
          { name: 'Home', url: `${SITE_URL}/` },
          { name: 'Blog', url: `${SITE_URL}/blog` },
          { name: author.name, url: `${SITE_URL}/authors/${author.slug}` },
        ])}
      />
      <AuthorPage author={author} />
    </>
  )
}
