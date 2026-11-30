<script setup lang="ts">

const route = useRoute()

// Fields declared in the collection schema (like `layout`) and built-in ones (like `title`)
// are stored as their own fields; any other frontmatter ends up under `meta`.
interface ContentPageWithLayout {
  layout?: string
  title?: string
  meta?: {
    layout?: string
    embeddedUrl?: string
    raceDate?: string
    signUpUrl?: string
    state?: string
  }
}

const { data: page } = await useAsyncData(`page-${route.params.slug}`, () => {
  return queryCollection('content').path(route.path).first()
})

if (!page.value) {
  throw createError({
    statusCode: 404,
    statusMessage: 'Page not found',
  })
}

const site = useSiteConfig()
const { socials } = useAppConfig()
const pageUrl = new URL(route.path, site.url).href
const description = page.value.seo?.description || page.value.description || descriptionFromBody(page.value.body)
const isPost = route.path.startsWith('/news/')

useSeoMeta({
  ...page.value.seo,
  description,
  ogTitle: page.value.title,
  ogDescription: description,
  ogUrl: pageUrl,
  ogType: isPost ? 'article' : 'website',
  articlePublishedTime: isPost ? route.path.match(/\d{4}-\d{2}-\d{2}/)?.[0] : undefined,
})

// The club's details on the home page, and a club race as an event until it has taken place.
const contentMeta = (page.value as ContentPageWithLayout).meta || {}
const structuredData = [
  route.path === '/' ? clubStructuredData(site.url, description, socials) : null,
  raceStructuredData({ ...contentMeta, path: route.path, title: page.value.title, description }, pageUrl, site.url),
].filter(Boolean)

useHead({
  // One address per page, so search engines don't split it across the Vercel and club domains.
  link: [{ rel: 'canonical', href: pageUrl }],
  script: structuredData.map(data => ({ type: 'application/ld+json', innerHTML: JSON.stringify(data) })),
})

// Resolve layout from frontmatter: `layout` is in the collection schema, so it's normally a
// field of its own; `meta.layout` covers collections that don't declare it.
const layoutName = computed(() => {
  const contentPage = page.value as ContentPageWithLayout | null
  const explicitLayout = contentPage?.layout || contentPage?.meta?.layout
  return (explicitLayout || 'default')
})

const embeddedUrl = computed(() => {
  const contentPage = page.value as ContentPageWithLayout | null
  const embeddedUrl = contentPage?.meta?.embeddedUrl
  return embeddedUrl?.trim() || ''
})

// News posts render their own header in the post layout; the home page leads with the hero.
const showTitle = computed(() => layoutName.value !== 'post' && route.path !== '/' && !!page.value?.title)

const embedTitle = computed(() => {
  const contentPage = page.value as ContentPageWithLayout | null
  const title = contentPage?.title?.trim()
  return title ? `${title} form` : 'Embedded form'
})
</script>

<template>
  <NuxtLayout :name="layoutName as any" class="bg-surface ring-1 ring-line sm:rounded-2xl sm:shadow-sm">
    <header v-if="showTitle" class="not-prose mb-8">
      <h1 class="text-3xl md:text-4xl leading-tight font-semibold text-ink text-balance">
        {{ page?.title }}
      </h1>
    </header>

    <ContentRenderer
      v-if="page"
      :value="page"
      :class="layoutName !== 'post' ? 'prose prose-neutral max-w-none dark:prose-invert prose-headings:font-semibold prose-pre:bg-raised' : ''"
    />

    <div v-if="embeddedUrl" class="not-prose mt-6">
      <iframe
        :src="embeddedUrl"
        :title="embedTitle"
        class="w-full min-h-[900px] rounded-xl ring-1 ring-line bg-white dark:bg-neutral-800"
        loading="lazy"
        referrerpolicy="no-referrer-when-downgrade"
      />
    </div>
  </NuxtLayout>
</template>
