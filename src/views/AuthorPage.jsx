import Link from 'next/link';
import { hrefFor } from '../lib/routes';
import '../components/ArticleLayout.css';

// An author's page: who they are, then everything they have written, newest first. It
// uses the blog's own styles, so it reads as part of the blog.
export default function AuthorPage({ author }) {
  const articles = [...author.articles].sort((a, b) => (b.isoDate || '').localeCompare(a.isoDate || ''));
  return (
    <div className="proxa-article">
      <section className="shell blog-index">
        <div className="author-head">
          {author.headshot && <img className="author-photo" src={author.headshot} alt={author.name} width="132" height="132" />}
          <div>
            <h1 className="blog-title">{author.name}</h1>
            {author.role && <p className="bio-role">{author.role}</p>}
            {author.bio && <p className="author-bio">{author.bio}</p>}
            {author.links.map((url) => (
              <a key={url} className="author-link" href={url} rel="me noopener" target="_blank">{/linkedin\.com/.test(url) ? 'LinkedIn' : 'Website'}</a>
            ))}
          </div>
        </div>
        <h2 className="related-head">Articles by {author.name}</h2>
        <ol className="news-list">
          {articles.map((a) => (
            <li key={a.id}>
              <Link className="news-row as-block" href={hrefFor('article', { slug: a.slug })}>
                <time dateTime={a.isoDate || undefined}>{a.date}</time>
                <span className="news-row-title">{a.title}</span>
                <span className="news-row-go" aria-hidden="true">→</span>
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
