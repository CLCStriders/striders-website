<script setup lang="ts">

interface NewsArchiveProps {
  // Group posts by publish year (the /archives page) or by category (the /categories page).
  by?: 'year' | 'category'
}

interface PostGroup {
  // The heading's anchor, e.g. #2019 or #race-reports, as on the old site.
  id: string
  label: string
  posts: NewsPost[]
}

const props = withDefaults(defineProps<NewsArchiveProps>(), {
  by: 'year',
})

const { data: posts } = await useNewsPosts()

const groups = computed<PostGroup[]>(() => {
  const groupsById = new Map<string, PostGroup>()

  for (const post of posts.value || []) {
    const labels = props.by === 'year' ? [postDate(post.path).slice(0, 4)] : postCategories(post)
    // A Set, so a post tagged both "Race Reports" and "Race reports" is listed once.
    const ids = new Set<string>()

    for (const label of labels) {
      const id = props.by === 'year' ? label : categorySlug(label)
      if (!id || ids.has(id)) continue
      ids.add(id)

      // Posts come newest first, so a category spelt two ways takes its newest spelling.
      const group = groupsById.get(id) ?? { id, label, posts: [] }
      group.posts.push(post)
      groupsById.set(id, group)
    }
  }

  // Years are already newest first; categories read better in alphabetical order.
  const all = [...groupsById.values()]
  return props.by === 'year' ? all : all.sort((a, b) => a.label.localeCompare(b.label))
})

// Under a year heading the year would repeat on every row.
const dateFormat: Intl.DateTimeFormatOptions = props.by === 'year'
  ? { day: 'numeric', month: 'long' }
  : { day: 'numeric', month: 'long', year: 'numeric' }
</script>

<template>
  <div class="not-prose">
    <nav :aria-label="by === 'year' ? 'Years' : 'Categories'" class="flex flex-wrap gap-x-5 gap-y-2">
      <a
        v-for="group in groups"
        :key="group.id"
        :href="`#${group.id}`"
        class="text-ink-2 transition-colors hover:text-ink"
      >
        {{ group.label }}
        <span class="ml-0.5 text-sm text-ink-3 tabular-nums">{{ group.posts.length }}</span>
      </a>
    </nav>

    <section v-for="group in groups" :key="group.id" class="mt-12">
      <!-- Clears the sticky navbar when a jump link scrolls here. -->
      <h2 :id="group.id" class="scroll-mt-28 text-2xl font-semibold text-ink">
        {{ group.label }}
      </h2>
      <ul class="mt-3 divide-y divide-line">
        <li
          v-for="post in group.posts"
          :key="post.path"
          class="py-3 sm:flex sm:items-baseline sm:justify-between sm:gap-6"
        >
          <NuxtLink
            :to="post.path"
            class="font-medium text-ink transition-colors hover:text-club-green-700 dark:hover:text-club-green-400"
          >
            {{ post.title }}
          </NuxtLink>
          <time
            :datetime="postDate(post.path)"
            class="mt-0.5 block shrink-0 text-sm text-ink-3 tabular-nums sm:mt-0"
          >
            {{ formatPostDate(postDate(post.path), dateFormat) }}
          </time>
        </li>
      </ul>
    </section>
  </div>
</template>
