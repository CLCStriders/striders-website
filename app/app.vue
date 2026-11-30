<script setup lang="ts">
import { Analytics } from '@vercel/analytics/nuxt';
const { cover } = useAppConfig()
const site = useSiteConfig()

useSeoMeta({
  // Social networks only read an absolute image URL.
  ogImage: new URL(cover, site.url).href,
  ogSiteName: 'CLC Striders',
  ogLocale: 'en_GB',
  twitterCard: 'summary_large_image',
})

useHead({
  // "About" becomes "About | CLC Striders"; titles that already name the club are left alone.
  titleTemplate: (title) => {
    if (!title) {
      return 'CLC Striders Running Club'
    }
    return title.includes('CLC Striders') ? title : `${title} | CLC Striders`
  },
  meta: [
    // Colours the browser bar on Android in the club green.
    { name: 'theme-color', content: '#4cb228' },
  ],
  link: [
    // Fallback for browsers without SVG favicons, such as Safari.
    {
      rel: 'icon',
      href: '/favicon.ico',
      sizes: '32x32',
    },
    // Browser tabs: one SVG whose black part turns white when the device is in dark mode.
    {
      rel: 'icon',
      type: 'image/svg+xml',
      href: '/assets/img/favicon.svg',
    },
    // Home screen icons (iOS, and Android via the web manifest).
    {
      rel: 'apple-touch-icon',
      sizes: '180x180',
      href: '/assets/img/apple-touch-icon.png',
    },
    {
      rel: 'manifest',
      href: '/assets/img/site.webmanifest',
    },
  ],
})
</script>

<template>
  <Analytics />
  <div class="sm:pt-6 sm:pb-10">
    <Html lang="en" />
    <NuxtLoadingIndicator />
    <AppNavbar />
    <NuxtPage />
    <AppFooter />
  </div>
</template>