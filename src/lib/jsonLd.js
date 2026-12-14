import { COMPANY, INSITEX, PRODUCTS } from '../content/company.js';
import { slugify } from '../fields/slugRules.js';
import { SITE_URL, OG_IMAGE, SITE_NAME } from './site.js';
import { parseYouTubeId, youTubeThumb } from './videos.js';

// Serialise structured data for a <script type="application/ld+json"> tag. "<" is
// escaped so content containing </script> can never break out of the tag.
export function jsonLdString(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c');
}

// og:image and schema.org image require absolute URLs — prefix SITE_URL for a
// relative path so social scrapers and rich-results can resolve it.
export function absUrl(u) {
  if (!u) return u;
  return /^https?:\/\//.test(u) ? u : SITE_URL + (u.startsWith('/') ? '' : '/') + u;
}

// "June 22, 2026" -> "2026-06-22" (schema.org wants ISO). Null if unparseable.
export function toIsoDate(d) {
  const n = Date.parse(d || '');
  return Number.isNaN(n) ? null : new Date(n).toISOString().slice(0, 10);
}

const ORG_ID = `${SITE_URL}/#org`;
const WEBSITE_ID = `${SITE_URL}/#website`;
const LOGO_URL = `${SITE_URL}/assets/proxa_horiz.png`;

// One id per person, so search engines know that the founder named on every page, the
// author of an article and the person on an author page are the same.
export const personId = (name) => `${SITE_URL}/#person-${slugify(name)}`;

// Site-wide graph, rendered once in the root layout: who publishes the site and who
// founded it, and that the site has a search box.
export function buildSiteLd() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': ORG_ID,
        name: SITE_NAME,
        legalName: COMPANY.legalName,
        url: `${SITE_URL}/`,
        logo: { '@type': 'ImageObject', url: LOGO_URL, width: 600, height: 137 },
        image: OG_IMAGE,
        description: COMPANY.description,
        disambiguatingDescription: COMPANY.disambiguation,
        address: { '@type': 'PostalAddress', ...COMPANY.address },
        founder: { '@id': personId(COMPANY.founder.name) },
        contactPoint: { '@type': 'ContactPoint', contactType: 'sales', url: `${SITE_URL}/contact`, availableLanguage: 'English' },
        knowsAbout: COMPANY.topics,
        sameAs: COMPANY.profiles.length ? COMPANY.profiles : undefined,
      },
      {
        '@type': 'Person',
        '@id': personId(COMPANY.founder.name),
        name: COMPANY.founder.name,
        jobTitle: COMPANY.founder.jobTitle,
        award: COMPANY.founder.award,
        worksFor: { '@id': ORG_ID },
      },
      {
        '@type': 'WebSite',
        '@id': WEBSITE_ID,
        url: `${SITE_URL}/`,
        name: SITE_NAME,
        inLanguage: 'en-US',
        publisher: { '@id': ORG_ID },
        potentialAction: {
          '@type': 'SearchAction',
          target: { '@type': 'EntryPoint', urlTemplate: `${SITE_URL}/search?q={search_term_string}` },
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  };
}

// A blog post (BlogPosting) or case study (Article). `article` is the shape the
// data layer returns: title, description, thumb, isoDate, updatedAt, author…
export function buildArticleLd(article, url, type = 'BlogPosting') {
  const image = article.ogImage || article.thumb;
  const author = !article.hideAuthor && article.author && article.author.name ? article.author : null;
  return {
    '@context': 'https://schema.org',
    '@type': type,
    headline: String(article.title || '').slice(0, 110),
    description: article.description || undefined,
    url,
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    image: image ? [absUrl(image)] : undefined,
    datePublished: article.isoDate || undefined,
    dateModified: article.updatedAt || article.isoDate || undefined,
    // A hidden or missing author is attributed to the organisation.
    author: author
      ? author.name === SITE_NAME
        ? { '@type': 'Organization', '@id': ORG_ID, name: SITE_NAME, url: `${SITE_URL}/authors/${author.slug}` }
        : { '@type': 'Person', '@id': personId(author.name), name: author.name, jobTitle: author.role || undefined, url: author.slug ? `${SITE_URL}/authors/${author.slug}` : undefined }
      : { '@id': ORG_ID },
    publisher: { '@type': 'Organization', '@id': ORG_ID, name: SITE_NAME, logo: { '@type': 'ImageObject', url: LOGO_URL } },
    articleSection: article.pillar || undefined,
    keywords: article.tags && article.tags.length ? article.tags.join(', ') : undefined,
    wordCount: article.words || undefined,
    isPartOf: { '@id': WEBSITE_ID },
    inLanguage: 'en-US',
  };
}

// An author's own page. `author` is the shape the data layer returns (lib/data/authors.ts).
export function buildAuthorLd(author) {
  const url = `${SITE_URL}/authors/${author.slug}`;
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    '@id': url,
    url,
    name: author.name,
    isPartOf: { '@id': WEBSITE_ID },
    inLanguage: 'en-US',
    // Articles by the company itself carry its name as their author.
    mainEntity: author.name === SITE_NAME ? { '@type': 'Organization', '@id': ORG_ID, name: SITE_NAME, description: author.bio || undefined, url } : {
      '@type': 'Person',
      '@id': personId(author.name),
      name: author.name,
      jobTitle: author.role || undefined,
      description: author.bio || undefined,
      image: author.headshot ? absUrl(author.headshot) : undefined,
      url,
      sameAs: author.links && author.links.length ? author.links : undefined,
      worksFor: { '@id': ORG_ID },
    },
  };
}

export function buildBreadcrumbLd(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      item: it.url,
    })),
  };
}

// FAQPage markup from an array of { q, a } — used by articles with FAQ blocks
// (and mirrors what the page-builder FAQ section emits).
export function buildFaqLd(items) {
  const list = (items || []).filter((f) => f.q && f.a);
  if (!list.length) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: list.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}

// VideoObject needs a name, thumbnail and upload date to be valid, so a video
// missing one is left out rather than emitted as something search engines reject.
export function buildVideosLd(videos) {
  const graph = (videos || [])
    .filter((v) => !v.noindex)
    .map((v) => {
      const ytId = parseYouTubeId(v.videoUrl);
      const thumb = v.thumbnail || (ytId ? youTubeThumb(ytId) : '');
      if (!thumb || !v.isoDate) return null;
      return {
        '@type': 'VideoObject',
        name: v.title,
        description: v.description || v.title,
        thumbnailUrl: absUrl(thumb),
        uploadDate: v.isoDate,
        embedUrl: ytId ? `https://www.youtube.com/embed/${ytId}` : undefined,
        contentUrl: !ytId && v.videoUrl ? absUrl(v.videoUrl) : undefined,
        transcript: v.transcript || undefined,
        publisher: { '@id': ORG_ID },
      };
    })
    .filter(Boolean);
  return graph.length ? { '@context': 'https://schema.org', '@graph': graph } : null;
}

// Fixed pages that are more than a plain WebPage, and the ones about the company itself.
const PAGE_TYPES = { about: 'AboutPage', contact: 'ContactPage' };
const ABOUT_ORG = new Set(['home', 'about', 'contact']);

// The audience of everything Proxa Labs sells.
const AUDIENCE = { '@type': 'BusinessAudience', audienceType: 'Biopharma commercial learning and development leaders' };

const software = ({ name, category, description }, url) => ({
  '@type': 'SoftwareApplication',
  '@id': `${url}${url.includes('#') ? '' : '#software'}`,
  name,
  description,
  url,
  applicationCategory: 'BusinessApplication',
  applicationSubCategory: category,
  operatingSystem: 'Web browser',
  publisher: { '@id': ORG_ID },
});

// What a page sells, if anything: the software on the product pages, a service on the others.
// No ratings or prices: there are none to report, and inventing them breaks search rules.
function offeringLd(pageId, { name, description, url }) {
  if (pageId === 'insitex') return { ...software(INSITEX, url), audience: AUDIENCE };
  if (pageId === 'platform') {
    return {
      ...software({ name: `${SITE_NAME} AI Platform`, category: 'AI learning platform', description }, url),
      audience: AUDIENCE,
      hasPart: PRODUCTS.map((p) => software(p, `${url}#${p.id}`)),
    };
  }
  if (['advisory', 'literacy', 'content', 'proxalab'].includes(pageId)) {
    return { '@type': 'Service', '@id': `${url}#service`, name, description, url, serviceType: name, provider: { '@id': ORG_ID }, areaServed: 'US', audience: AUDIENCE };
  }
  return null;
}

// Structured data for a fixed marketing page: { name, description, url, image, updatedAt }.
// The page itself comes first, then what it offers.
/**
 * @param {string} pageId
 * @param {{ name: string, description?: string, url: string, image?: string, updatedAt?: string }} page
 */
export function buildPageLd(pageId, { name, description, url, image, updatedAt }) {
  const offering = offeringLd(pageId, { name, description, url });
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': PAGE_TYPES[pageId] || 'WebPage',
        '@id': url,
        url,
        name,
        description,
        inLanguage: 'en-US',
        isPartOf: { '@id': WEBSITE_ID },
        about: ABOUT_ORG.has(pageId) ? { '@id': ORG_ID } : undefined,
        mainEntity: offering ? { '@id': offering['@id'] } : undefined,
        primaryImageOfPage: image ? { '@type': 'ImageObject', url: absUrl(image) } : undefined,
        dateModified: updatedAt,
      },
      ...(offering ? [offering] : []),
    ],
  };
}

// A listing page (blog, news, case studies) with its items in order.
export function buildCollectionLd({ name, description, url, type = 'CollectionPage' }, items) {
  return {
    '@context': 'https://schema.org',
    '@type': type,
    name,
    description: description || undefined,
    url,
    isPartOf: { '@id': WEBSITE_ID },
    publisher: { '@id': ORG_ID },
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: (items || []).map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, url: it.url })),
    },
  };
}
