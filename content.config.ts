import { defineCollection, defineContentConfig } from '@nuxt/content'
import { asSitemapCollection } from '@nuxtjs/sitemap/content'
import { z } from 'zod'

/**
 * Every page and news post lives in this single collection.
 * Keep collections non-overlapping: a file matched by two collections is
 * stored twice and shows up twice in the Nuxt Studio editor.
 * News posts are queried by path instead (see app/components/NewsListing.vue).
 *
 * asSitemapCollection lists every page in /sitemap.xml. Without it the sitemap only
 * finds pages linked from others, which misses older news posts: the news list pages
 * through posts with buttons rather than links.
 */
const pages = asSitemapCollection({
  type: 'page',
  source: '**',
  schema: z.object({
    layout: z.string().optional(),
  }),
}, {
  name: 'content',
  // News posts carry their publish date in the path; use it as the last-modified date.
  // An arrow function, because the sitemap module copies this into generated code as text.
  onUrl: (url) => {
    const date = String(url.loc).match(/\d{4}-\d{2}-\d{2}/)?.[0]
    if (date) {
      url.lastmod = date
    }
  },
})

// The sitemap helper rebuilds the schema, so keep other frontmatter fields (read from `meta`).
pages.schema = pages.schema.passthrough()

export default defineContentConfig({
  collections: {
    content: defineCollection(pages),
  },
})
