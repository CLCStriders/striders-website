<script setup lang="ts">
const appConfig = useAppConfig();
const currentYear = new Date().getFullYear();

const footerLinks = [
  { title: 'Privacy', path: '/privacy' },
  { title: 'Terms', path: '/terms' },
  { title: 'Cookies', path: '/cookies' },
  { title: 'Directory', path: '/directory' },
  { title: 'Archives', path: '/archives' },
  { title: 'Categories', path: '/categories' },
];
</script>

<template>
  <footer class="mx-auto mt-6 max-w-5xl">
    <div
      class="flex flex-col items-center gap-4 px-4 py-6 bg-surface ring-1 ring-line sm:px-8 sm:rounded-2xl sm:shadow-sm md:flex-row md:justify-between"
    >
      <!-- Footer Links -->
      <nav aria-label="Footer" class="flex flex-wrap justify-center items-center gap-x-5 gap-y-2 text-sm text-ink-2">
        <span class="text-ink">© {{ currentYear }} CLC Striders</span>
        <NuxtLink
          v-for="link in footerLinks"
          :key="link.path"
          :to="link.path"
          class="transition-colors hover:text-ink"
        >
          {{ link.title }}
        </NuxtLink>
      </nav>

      <!-- Social Icons -->
      <div class="flex items-center gap-1">
        <a
          v-if="appConfig.socials?.instagram"
          class="icon-btn"
          :href="`https://instagram.com/${appConfig.socials?.instagram}`"
          title="Instagram"
          aria-label="Instagram"
        >
          <Icon class="size-4.5" name="i-simple-icons-instagram" />
        </a>
        <a
          v-if="appConfig.socials?.facebook"
          class="icon-btn"
          :href="`https://facebook.com/${appConfig.socials?.facebook}`"
          title="Facebook"
          aria-label="Facebook"
        >
          <Icon class="size-4.5" name="i-simple-icons-facebook" />
        </a>
        <a
          v-if="appConfig.socials?.github"
          class="icon-btn"
          :href="`https://github.com/${appConfig.socials?.github}`"
          title="GitHub"
          aria-label="GitHub"
        >
          <Icon class="size-4.5" name="i-simple-icons-github" />
        </a>
        <a
          v-if="appConfig.socials?.strava"
          class="icon-btn"
          :href="`https://www.strava.com/clubs/${appConfig.socials?.strava}`"
          title="Strava"
          aria-label="Strava"
        >
          <Icon class="size-4.5" name="i-simple-icons-strava" />
        </a>
      </div>
    </div>
  </footer>
</template>
