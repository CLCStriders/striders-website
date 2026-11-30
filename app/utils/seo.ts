// Page descriptions and schema.org data for search engines and link previews.

// Nuxt Content stores page bodies as "minimark": [tag, props, ...children], with text as strings.
type MinimarkNode = string | [string, Record<string, unknown>, ...unknown[]]

const textOf = (node: MinimarkNode): string =>
  typeof node === 'string' ? node : node.slice(2).map(child => textOf(child as MinimarkNode)).join('')

const truncate = (text: string, limit: number) => {
  if (text.length <= limit) {
    return text
  }
  const cut = text.lastIndexOf(' ', limit - 1)
  return `${text.slice(0, cut > 0 ? cut : limit - 1).replace(/[\s,.;:–-]+$/, '')}…`
}

/** The first paragraph of a page body as plain text, for pages without a description. */
export const descriptionFromBody = (body: unknown, limit = 160) => {
  const nodes = (body as { value?: MinimarkNode[] } | null | undefined)?.value
  if (!Array.isArray(nodes)) {
    return ''
  }

  for (const node of nodes) {
    if (Array.isArray(node) && node[0] === 'p') {
      const text = textOf(node).replace(/\s+/g, ' ').trim()
      if (text) {
        return truncate(text, limit)
      }
    }
  }
  return ''
}

interface Socials {
  facebook?: string
  instagram?: string
  strava?: string
}

/** Describes the club itself, for the home page. */
export const clubStructuredData = (siteUrl: string, description: string, socials: Socials = {}) => ({
  '@context': 'https://schema.org',
  '@type': 'SportsOrganization',
  'name': 'CLC Striders Running Club',
  'alternateName': 'CLC Striders',
  'url': new URL('/', siteUrl).href,
  'logo': new URL('/assets/img/android-chrome-512x512.png', siteUrl).href,
  'image': new URL('/cover.jpg', siteUrl).href,
  description,
  'sport': 'Running',
  'foundingDate': '2008',
  'location': {
    '@type': 'Place',
    'name': 'CLC Health & Fitness Centre',
    'address': {
      '@type': 'PostalAddress',
      'streetAddress': 'Malvern Road',
      'addressLocality': 'Cheltenham',
      'addressCountry': 'GB',
    },
  },
  'sameAs': [
    socials.facebook && `https://www.facebook.com/${socials.facebook}`,
    socials.instagram && `https://www.instagram.com/${socials.instagram}`,
    socials.strava && `https://www.strava.com/clubs/${socials.strava}`,
  ].filter(Boolean),
})

// Fixed details of the club's own races, keyed by page. Each race page sets only its next
// start time, in a `raceDate` frontmatter field.
const RACE_VENUES: Record<string, { name: string, postcode: string }> = {
  '/boddington-10': { name: 'The Gloucester Old Spot', postcode: 'GL51 9SY' },
}

const AVAILABILITY: Record<string, string> = {
  open: 'https://schema.org/InStock',
  full: 'https://schema.org/SoldOut',
  opensoon: 'https://schema.org/PreOrder',
}

export interface RacePage {
  path: string
  title?: string
  description?: string
  raceDate?: string
  signUpUrl?: string
  state?: string
}

/**
 * Describes a club race as an event for search engines. Returns null once the race has
 * started, so a `raceDate` nobody updated after the race never shows as an upcoming event.
 */
export const raceStructuredData = (race: RacePage, pageUrl: string, siteUrl: string, now = new Date()) => {
  const venue = RACE_VENUES[race.path]
  const start = race.raceDate ? new Date(race.raceDate) : null
  if (!venue || !start || Number.isNaN(start.getTime()) || start <= now) {
    return null
  }

  const availability = AVAILABILITY[(race.state || '').toLowerCase()]
  return {
    '@context': 'https://schema.org',
    '@type': 'SportsEvent',
    'name': `${race.title} ${start.getFullYear()}`,
    'description': race.description,
    'startDate': start.toISOString(),
    'eventStatus': 'https://schema.org/EventScheduled',
    'eventAttendanceMode': 'https://schema.org/OfflineEventAttendanceMode',
    'sport': 'Running',
    'url': pageUrl,
    'location': {
      '@type': 'Place',
      'name': venue.name,
      'address': {
        '@type': 'PostalAddress',
        'postalCode': venue.postcode,
        'addressCountry': 'GB',
      },
    },
    'organizer': {
      '@type': 'SportsOrganization',
      'name': 'CLC Striders Running Club',
      'url': new URL('/', siteUrl).href,
    },
    ...(race.signUpUrl && {
      offers: {
        '@type': 'Offer',
        'url': race.signUpUrl,
        ...(availability && { availability }),
      },
    }),
  }
}
