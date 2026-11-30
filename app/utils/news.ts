// Helpers for news posts, shared by the news list, the archives and the post layout.

export interface NewsPost {
  path: string
  title: string
  // Frontmatter fields that aren't in the collection schema (like categories) live under `meta`.
  meta?: { categories?: unknown }
}

// Posts carry their publish date in the file name, e.g. 2025-11-18-title.md -> 2025-11-18.
export const postDate = (path: string) => path.match(/\d{4}-\d{2}-\d{2}/)?.[0] || ''

// "18 November 2025"; pass other options to leave out the year under a year heading.
export const formatPostDate = (
  date: string,
  options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' },
) => {
  if (!date) return ''
  // No time zone suffix, so it's read as local midnight and never slips to the day before.
  return new Date(`${date}T00:00:00`).toLocaleDateString('en-GB', options)
}

// Older posts store categories as a list, a single string or an empty value.
export const postCategories = (post: Pick<NewsPost, 'meta'>): string[] => {
  const categories = post.meta?.categories
  if (Array.isArray(categories)) {
    return categories.filter((category): category is string => typeof category === 'string' && category.length > 0)
  }
  return typeof categories === 'string' && categories ? [categories] : []
}

// "Cross Country Reports" -> "cross-country-reports": the anchors the old site used on /categories/.
export const categorySlug = (category: string) =>
  category.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
