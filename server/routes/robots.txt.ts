// Built from the site URL in nuxt.config.ts, so the sitemap address follows a domain change.
export default defineEventHandler((event) => {
  const { url } = getSiteConfig(event)

  setHeader(event, 'content-type', 'text/plain; charset=utf-8')

  return [
    'User-agent: *',
    // The Nuxt Studio content editor.
    'Disallow: /admin',
    '',
    `Sitemap: ${new URL('/sitemap.xml', url).href}`,
    '',
  ].join('\n')
})
