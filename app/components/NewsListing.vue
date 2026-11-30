<script setup lang="ts">

interface NewsListingProps {
  limit?: number | string
  showAllLink?: boolean | string
}

const props = withDefaults(defineProps<NewsListingProps>(), {
  limit: 0,
  showAllLink: false,
})

const itemsPerPage = 10
const currentPage = ref(1)

const { data: allPosts } = await useNewsPosts()

const parsedLimit = computed(() => {
  const value = typeof props.limit === 'string' ? parseInt(props.limit, 10) : props.limit
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0
})

const isLimited = computed(() => parsedLimit.value > 0)
const shouldShowAllLink = computed(() => props.showAllLink === true || props.showAllLink === 'true')


// Newest first, as fetched.
const sortedPosts = computed<NewsPost[]>(() => allPosts.value || [])

const totalPages = computed(() => Math.ceil(sortedPosts.value.length / itemsPerPage))

const visiblePages = computed(() => {
  const pages = []
  const maxVisible = 5
  let start = Math.max(1, currentPage.value - Math.floor(maxVisible / 2))
  const end = Math.min(totalPages.value, start + maxVisible - 1)
  
  // Adjust start if we're near the end
  if (end - start < maxVisible - 1) {
    start = Math.max(1, end - maxVisible + 1)
  }
  
  for (let i = start; i <= end; i++) {
    pages.push(i)
  }
  return pages
})


const paginatedPosts = computed<NewsPost[]>(() => {
  const start = (currentPage.value - 1) * itemsPerPage
  return sortedPosts.value.slice(start, start + itemsPerPage)
})

const visiblePosts = computed<NewsPost[]>(() => {
  if (isLimited.value) {
    return sortedPosts.value.slice(0, parsedLimit.value)
  }

  return paginatedPosts.value
})

</script>

<template>
  <div class="not-prose">
    <ul class="divide-y divide-line">
      <li v-for="post in visiblePosts" :key="post.path">
        <NuxtLink :to="post.path" class="group block py-4">
          <span class="block text-lg leading-7 font-medium text-ink transition-colors group-hover:text-club-green-700 dark:group-hover:text-club-green-400">
            {{ post.title }}
          </span>
          <span class="mt-1 block text-sm text-ink-3 tabular-nums">
            {{ formatPostDate(postDate(post.path)) }}
            <template v-if="postCategories(post).length > 0">
              · {{ postCategories(post).join(', ') }}
            </template>
          </span>
        </NuxtLink>
      </li>
    </ul>

    <!-- Pagination -->
    <nav v-if="!isLimited && totalPages > 1" aria-label="News pages" class="mt-8 flex flex-wrap justify-center items-center gap-2">
      <button
        type="button"
        class="btn btn-sm btn-secondary"
        :disabled="currentPage === 1"
        @click="currentPage = currentPage - 1"
      >
        <Icon name="lucide:chevron-left" class="size-4 -ml-1" aria-hidden="true" />
        Previous
      </button>

      <button
        v-for="page in visiblePages"
        :key="page"
        type="button"
        :class="['btn btn-sm btn-secondary min-w-8 px-0 tabular-nums', { 'btn-current': currentPage === page }]"
        :aria-current="currentPage === page ? 'page' : undefined"
        @click="currentPage = page"
      >
        {{ page }}
      </button>

      <button
        type="button"
        class="btn btn-sm btn-secondary"
        :disabled="currentPage === totalPages"
        @click="currentPage = currentPage + 1"
      >
        Next
        <Icon name="lucide:chevron-right" class="size-4 -mr-1" aria-hidden="true" />
      </button>
    </nav>

    <div v-if="isLimited && shouldShowAllLink" class="mt-6 flex justify-start">
      <NuxtLink to="/news" class="btn btn-sm btn-secondary">
        All news
        <Icon name="lucide:arrow-right" class="size-4 -mr-1" aria-hidden="true" />
      </NuxtLink>
    </div>
  </div>
</template>
