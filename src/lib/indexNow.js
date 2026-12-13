import { SITE_URL } from './site.js'

// IndexNow: tells Bing and the other search engines that take part (Bing's index is one of
// the sources behind Copilot and ChatGPT search) which pages just changed, so they come back
// within minutes instead of days. https://www.indexnow.org/documentation
//
// The key is public by design: search engines compare it with the file of the same name in
// public/, which proves that the message comes from this site.
export const INDEXNOW_KEY = '10e83666ffa877e1b425060edde9a6c4'
const ENDPOINT = 'https://api.indexnow.org/indexnow'

// Route patterns ("/blog/[slug]") and files for machines are not pages.
const isPage = (path) => path.startsWith('/') && !path.includes('[') && !/\.(xml|txt)$/.test(path)

/**
 * The message for a list of site paths, or null when none of them is a page.
 * @param {string[]} paths
 */
export function indexNowBody(paths) {
  const urlList = [...new Set(paths)].filter(isPage).map((path) => SITE_URL + path)
  return urlList.length ? { host: new URL(SITE_URL).host, key: INDEXNOW_KEY, urlList } : null
}

/**
 * Announce changed pages. Only the live server does this (INDEXNOW=1, set by the deploy), so
 * local and CI runs never report test pages. Never throws: publishing must not depend on it.
 * @param {string[]} paths
 */
export async function pingIndexNow(paths) {
  const body = process.env.INDEXNOW === '1' ? indexNowBody(paths) : null
  if (!body) return
  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
    })
    if (!res.ok) console.warn(`IndexNow answered ${res.status} for ${body.urlList.length} page(s)`)
  } catch (err) {
    console.warn('IndexNow could not be reached:', err instanceof Error ? err.message : err)
  }
}
