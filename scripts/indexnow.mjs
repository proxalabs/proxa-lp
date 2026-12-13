// Tells search engines (through IndexNow) that the pages of the live site may have changed.
// deploy.sh runs it after a release; the CMS does the same by itself for every page an
// editor changes (src/lib/indexNow.js).
//
//   node scripts/indexnow.mjs              # every page in the sitemap
//   node scripts/indexnow.mjs /platform /  # only these
import { pingIndexNow } from '../src/lib/indexNow.js'
import { SITE_URL } from '../src/lib/site.js'

let paths = process.argv.slice(2)
if (!paths.length) {
  const xml = await (await fetch(`${SITE_URL}/sitemap.xml`)).text()
  paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(SITE_URL, '') || '/')
}
process.env.INDEXNOW = '1'
await pingIndexNow(paths)
console.log(`Announced ${paths.length} page(s) of ${SITE_URL} through IndexNow`)
