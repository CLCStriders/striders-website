<script setup lang="ts">
const route = useRoute();

// Query the page data to get the title
const { data: page } = await useAsyncData(
  `layout-page-${route.params.slug}`,
  () => {
    return queryCollection("content").path(route.path).first();
  },
);

// Extract date from path (e.g., /news/2024/2024-01-15-Race-reports -> 2024-01-15)
const extractedDate = postDate(route.path);

// Each category links to its list of posts on the categories page.
const categories = computed(() => (page.value ? postCategories(page.value) : []));
</script>

<template>
  <div class="w-full max-w-5xl px-4 py-10 mx-auto sm:px-6 lg:px-8">
    <div>
      <!-- Header with back link -->
      <header class="mb-8 border-b border-line pb-8">
        <NuxtLink
          to="/news"
          class="inline-flex items-center gap-2 mb-6 text-sm font-medium text-ink-2 transition-colors hover:text-ink"
        >
          <Icon name="lucide:arrow-left" class="size-4" aria-hidden="true" />
          All news
        </NuxtLink>
        <h1 class="text-3xl md:text-4xl leading-tight font-semibold text-ink text-balance">
          {{ page?.title }}
        </h1>
        <p class="mt-3 text-sm text-ink-3 tabular-nums">
          <time :datetime="extractedDate">{{ formatPostDate(extractedDate) }}</time>
          <template v-for="category in categories" :key="category">
            ·
            <NuxtLink
              :to="`/categories#${categorySlug(category)}`"
              class="transition-colors hover:text-ink"
            >
              {{ category }}
            </NuxtLink>
          </template>
        </p>
      </header>

      <!-- Main content -->
      <div
        class="prose prose-neutral max-w-none dark:prose-invert prose-headings:font-semibold prose-pre:bg-raised"
      >
        <slot />
      </div>
    </div>
  </div>
</template>
