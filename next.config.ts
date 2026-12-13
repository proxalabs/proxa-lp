import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const dirname = path.dirname(fileURLToPath(import.meta.url))

// The public site's Content-Security-Policy, carried over from the old hosting
// config (minus Google Fonts, which are self-hosted now). The CMS at /admin and
// the API are left out: the admin loads its code editor from a CDN.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https:",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "img-src 'self' data: blob: https:",
  "connect-src 'self' https:",
  "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com",
  "media-src 'self' https: blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ')

const SECURITY_HEADERS = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'geolocation=(), microphone=(), camera=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
]

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // The AWS deploy builds into a second folder while the site keeps running from the first.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  async headers() {
    return [
      { source: '/:path*', headers: SECURITY_HEADERS },
      // Development needs eval and a websocket for hot reload, so the policy is
      // enforced in production builds only.
      ...(process.env.NODE_ENV === 'production'
        ? [{ source: '/((?!admin(?:/|$)|api(?:/|$)|_next/).*)', headers: [{ key: 'Content-Security-Policy', value: CSP }] }]
        : []),
      // Self-hosted fonts never change; brand images change rarely.
      { source: '/fonts/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
      // The brief behind a page that is itself hidden from search engines.
      { source: '/future-proofing-your-organization.pdf', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }] },
      { source: '/assets/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }] },
    ]
  },
  // Required on some platforms until Turbopack resolves Payload's Sass paths itself.
  sassOptions: {
    loadPaths: ['./node_modules/@payloadcms/ui/dist/scss/'],
  },
  turbopack: {
    root: dirname,
  },
  // Short links: /proxa-labs is the lab's old address, /letsmeet is handed out at events.
  async redirects() {
    return [
      { source: '/proxa-labs', destination: '/the-lab', permanent: true },
      { source: '/letsmeet', destination: '/contact', permanent: true },
      // The Resources page was removed; its menu held the articles.
      { source: '/resources', destination: '/blog', permanent: true },
      // Still listed by search engines from the site before this one.
      { source: '/about-proxa-labs', destination: '/about', permanent: true },
    ]
  },
}

const config = withPayload(nextConfig, { devBundleServerPackages: false })

// Payload asks the browser for its light or dark setting on every address ("Critical-CH"), so
// that the admin opens in the right colours. Chrome answers by dropping the page it is loading
// and asking for it again, which cost every first visit to the public site a second round trip
// (0.6 s on a phone). Only the admin uses the setting, so only the admin asks for it.
const allHeaders = config.headers
config.headers = async () =>
  ((await allHeaders?.()) || []).map((rule) =>
    rule.headers.some((h) => h.key === 'Critical-CH') ? { ...rule, source: '/admin/:path*' } : rule,
  )

export default config
