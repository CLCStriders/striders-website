// Sends links to the old site's pages to where those pages are now. Prerendered pages are
// served before this runs, so it only sees addresses the new site doesn't have.
import oldSiteUrls from '../old-site-urls.json'

// Old addresses (decoded, lower case, no trailing slash) and their new pages. Built from the
// old site's sitemap and the permalinks its posts used.
const movedPages: Record<string, string> = oldSiteUrls

const pathKey = (path: string) => {
  let decoded = path
  try {
    decoded = decodeURIComponent(decoded)
  } catch {
    // Malformed escapes can't match an old address; look the path up as it came.
  }
  return decoded.toLowerCase().replace(/\/+$/, '') || '/'
}

// The old site kept news at /news/2019-05-12-slug; it now lives at /news/2019/2019-05-12-slug.
const newsPath = (key: string) => {
  const match = key.match(/^\/news\/((\d{4})-\d{2}-\d{2}-[^/]+)$/)
  return match ? `/news/${match[2]}/${match[1]}` : undefined
}

export default defineEventHandler((event) => {
  const { pathname, search } = getRequestURL(event)
  const key = pathKey(pathname)
  const target = movedPages[key] ?? newsPath(key)

  if (target) {
    // Keep the query string, such as tracking tags on links shared to social media.
    return sendRedirect(event, target + search, 301)
  }
})
