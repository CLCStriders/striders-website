<script setup lang="ts">
interface RacePageData {
  state?: string
  signUpYear?: number | string
  signUpUrl?: string
  openSoonMessage?: string
}

const route = useRoute()

const { data: page } = await useAsyncData(`race-status-${route.path}`, () =>
  queryCollection('content').path(route.path).first(),
)

// Nuxt Content v3 puts frontmatter fields not declared in the collection schema under `meta`.
const racePage = computed<RacePageData>(() => {
  const value = (page.value || {}) as RacePageData & { meta?: RacePageData }
  return { ...(value.meta || {}), ...value }
})
const state = computed(() => (racePage.value.state || '').toLowerCase())
const signUpYear = computed(() => racePage.value.signUpYear || '')
const signUpUrl = computed(() => racePage.value.signUpUrl || '')
const openSoonMessage = computed(() => racePage.value.openSoonMessage || 'Entries for the Boddington 10 will be available soon.')

const stateClass = computed(() => {
  switch (state.value) {
    case 'open':
      return 'race-alert-success'
    case 'full':
      return 'race-alert-warning'
    case 'closed':
      return 'race-alert-danger'
    case 'opensoon':
      return 'race-alert-info'
    default:
      return ''
  }
})
</script>

<template>
  <div v-if="stateClass" class="not-prose race-alert" :class="stateClass" role="status" aria-live="polite">
    <template v-if="state === 'open'">
      <a v-if="signUpUrl" :href="signUpUrl" target="_blank" rel="noopener noreferrer">
        Entries for the {{ signUpYear }} Boddington 10 are open. Places are limited, so enter early
      </a>
      <span v-else>
        Entries for the {{ signUpYear }} Boddington 10 are open. Places are limited, so enter early
      </span>
    </template>

    <template v-else-if="state === 'full'">
      The {{ signUpYear }} Boddington 10 is full.
      <template v-if="signUpUrl">
        A waiting list can be joined via
        <a :href="signUpUrl" target="_blank" rel="noopener noreferrer">Entry Central</a>
      </template>
    </template>

    <template v-else-if="state === 'closed'">
      Entries for the Boddington 10 are currently closed.
    </template>

    <template v-else-if="state === 'opensoon'">
      {{ openSoonMessage }}
    </template>
  </div>
</template>

<style scoped>
.race-alert {
  margin-bottom: 16px;
  border: 1px solid transparent;
  border-radius: 8px;
  padding: 12px 16px;
  font-weight: 500;
}

.race-alert a {
  color: inherit;
  text-decoration: underline;
}

.race-alert-success {
  background: rgb(220 252 231 / 1);
  border-color: rgb(34 197 94 / 0.4);
  color: rgb(22 101 52 / 1);
}

.race-alert-warning {
  background: rgb(254 243 199 / 1);
  border-color: rgb(245 158 11 / 0.45);
  color: rgb(146 64 14 / 1);
}

.race-alert-danger {
  background: rgb(254 226 226 / 1);
  border-color: rgb(239 68 68 / 0.45);
  color: rgb(153 27 27 / 1);
}

.race-alert-info {
  background: rgb(224 242 254 / 1);
  border-color: rgb(59 130 246 / 0.45);
  color: rgb(30 64 175 / 1);
}

.dark .race-alert-success {
  background: rgb(20 83 45 / 0.35);
  border-color: rgb(74 222 128 / 0.45);
  color: rgb(187 247 208 / 1);
}

.dark .race-alert-warning {
  background: rgb(120 53 15 / 0.3);
  border-color: rgb(251 191 36 / 0.45);
  color: rgb(254 240 138 / 1);
}

.dark .race-alert-danger {
  background: rgb(127 29 29 / 0.32);
  border-color: rgb(248 113 113 / 0.45);
  color: rgb(254 202 202 / 1);
}

.dark .race-alert-info {
  background: rgb(30 58 138 / 0.3);
  border-color: rgb(96 165 250 / 0.45);
  color: rgb(191 219 254 / 1);
}
</style>
