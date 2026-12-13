import { getIndexable } from '@/lib/data/listing'
import { getPost } from '@/lib/data/posts'
import { bodyToMarkdown, buildLlmsFullTxt } from '@/lib/llms'

// llms-full.txt: every question and answer on the site and every article, as plain text.
export const revalidate = 300

export async function GET() {
  const { posts } = await getIndexable()
  const articles = await Promise.all(
    posts.map(async ({ path, title, date }) => {
      const article = await getPost(path.replace('/blog/', ''))
      return { path, title, date, author: article && !article.hideAuthor ? article.author.name : '', text: bodyToMarkdown(article?.body || []) }
    }),
  )
  return new Response(buildLlmsFullTxt(articles), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
