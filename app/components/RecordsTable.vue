<script setup lang="ts">
import { onMounted, watch } from 'vue'
import DataTable from 'datatables.net-vue3'
import type { Config } from 'datatables.net'
import { parseCsvText } from '../utils/csv'

interface RecordsPageData {
  datatype?: string
  datagender?: string
  meta?: {
    datatype?: string
    datagender?: string
  }
}

interface Props {
  datatype?: string
  datagender?: string
}

const props = withDefaults(defineProps<Props>(), {
  datatype: '',
  datagender: '',
})

const route = useRoute()

const { data: page } = await useAsyncData(
  `records-table-page-${route.path}`,
  () => queryCollection('content').path(route.path).first(),
  { watch: [() => route.path] },
)

const currentPage = computed<RecordsPageData>(() => (page.value || {}) as RecordsPageData)

const derivedFiltersFromRoute = computed(() => {
  const slug = route.path.replace(/^\/+|\/+$/g, '').toLowerCase()
  const match = slug.match(/^(men|women)(road|track|field|multi|parkrun)records$/)

  if (!match) {
    return { datatype: '', datagender: '' }
  }

  return {
    datagender: match[1] || '',
    datatype: match[2] || '',
  }
})

const datatype = computed(() => {
  return (
    props.datatype
    || currentPage.value.datatype
    || currentPage.value.meta?.datatype
    || derivedFiltersFromRoute.value.datatype
    || ''
  ).toLowerCase()
})

const datagender = computed(() => {
  return (
    props.datagender
    || currentPage.value.datagender
    || currentPage.value.meta?.datagender
    || derivedFiltersFromRoute.value.datagender
    || ''
  ).toLowerCase()
})
const resultLabel = computed(() => (datatype.value === 'field' ? 'Distance (m)' : 'Time'))

const headers = ref<string[]>([])
const allRows = ref<string[][]>([])
const loadError = ref('')
const isLoaded = ref(false)

const columns = computed(() =>
  headers.value.map((header, index) => ({
    title: index === 9 ? resultLabel.value : header,
  })),
)

const normalizeToken = (value: string) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '')

const matchesType = (rowType: string, filter: string) => {
  if (!filter) {
    return true
  }

  const normalizedRowType = normalizeToken(rowType)
  const normalizedFilter = normalizeToken(filter)

  if (normalizedFilter === 'multi') {
    return normalizedRowType.startsWith('multi')
  }

  return normalizedRowType.startsWith(normalizedFilter)
}

const matchesGender = (rowGender: string, filter: string) => {
  if (!filter) {
    return true
  }

  const normalizedRowGender = normalizeToken(rowGender)
  const normalizedFilter = normalizeToken(filter)

  if (normalizedFilter === 'men') {
    return ['men', 'male', 'm'].includes(normalizedRowGender)
  }

  if (normalizedFilter === 'women') {
    return ['women', 'female', 'f', 'ladies', 'lady'].includes(normalizedRowGender)
  }

  return normalizedRowGender === normalizedFilter
}

// Every record for this page's type and gender, before the distance and age group filters.
const pageRows = computed(() => {
  const typeFilter = datatype.value
  const genderFilter = datagender.value

  return allRows.value.filter((row) => {
    const rowType = (row[0] || '').toLowerCase()
    const rowGender = (row[2] || '').toLowerCase()

    if (!matchesType(rowType, typeFilter)) {
      return false
    }

    if (!matchesGender(rowGender, genderFilter)) {
      return false
    }

    const holder = (row[8] || '').trim()
    if (!holder || holder === '-') {
      return false
    }

    return true
  })
})

const selectedDistance = ref('')
const selectedAgeGroup = ref('')

// Some CSV values are HTML, like "Half&nbsp;Marathon"; the table renders them, but a dropdown
// option shows its text literally, so decode the label.
const toPlainText = (html: string) =>
  typeof DOMParser === 'undefined' ? html : new DOMParser().parseFromString(html, 'text/html').body.textContent || html

// Distinct values of a column, in the order of its numeric sort column (shortest distance or
// youngest age group first).
const optionsFor = (valueIndex: number, sortIndex: number) => {
  const sortKeys = new Map<string, number>()
  pageRows.value.forEach((row) => {
    const value = row[valueIndex] || ''
    if (value && !sortKeys.has(value)) {
      sortKeys.set(value, Number(row[sortIndex]) || 0)
    }
  })

  return [...sortKeys.entries()]
    .sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0]))
    .map(([value]) => ({ value, label: toPlainText(value) }))
}

const distanceOptions = computed(() => optionsFor(4, 5))
const ageGroupOptions = computed(() => optionsFor(6, 7))

const rows = computed(() =>
  pageRows.value.filter((row) =>
    (!selectedDistance.value || row[4] === selectedDistance.value)
    && (!selectedAgeGroup.value || row[6] === selectedAgeGroup.value),
  ),
)

const clearFilters = () => {
  selectedDistance.value = ''
  selectedAgeGroup.value = ''
}

watch(() => route.path, clearFilters)

// Each records page is already filtered by type and gender, so those columns would repeat
// the same value on every row; only show them when the table isn't filtered by them.
const hiddenColumns = computed(() => [
  ...(datatype.value ? [0] : []),
  1,
  ...(datagender.value ? [2] : []),
  3,
  5,
  7,
  10,
  13,
])

const options = computed<Config>(() => ({
  order: [
    [1, 'asc'] as [number, 'asc' | 'desc'],
    [5, 'asc'] as [number, 'asc' | 'desc'],
    [7, 'asc'] as [number, 'asc' | 'desc'],
  ],
  responsive: true,
  autoWidth: false,
  deferRender: true,
  pageLength: 50,
  columnDefs: [
    { targets: hiddenColumns.value, visible: false, searchable: false },
    { targets: 4, className: 'all dt-nowrap', responsivePriority: 1 },
    { targets: 6, className: 'all dt-nowrap', responsivePriority: 2 },
    // Holder may wrap: relay teams list four names, which would otherwise push the table off a phone screen.
    { targets: 8, className: 'all dt-wrap-words', responsivePriority: 3 },
    { targets: 9, className: 'dt-nowrap', responsivePriority: 4 },
    { targets: 11, className: 'dt-wrap', responsivePriority: 5 },
    { targets: 12, className: 'dt-nowrap', responsivePriority: 6 },
  ],
}))

onMounted(async () => {
  try {
    const response = await fetch('/data/records.csv')
    if (!response.ok) {
      throw new Error(`Failed to load records.csv (${response.status})`)
    }

    const csvText = await response.text()
    const parsed = parseCsvText(csvText)

    headers.value = parsed.headers
    allRows.value = parsed.rows
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : 'Failed to load records table.'
  } finally {
    isLoaded.value = true
  }
})
</script>

<template>
  <div class="not-prose mt-4">
    <p v-if="loadError" class="text-red-600 dark:text-red-400">
      {{ loadError }}
    </p>

    <ClientOnly>
      <!-- A filter with a single choice (parkrun is always 5km) would do nothing, so it's left out. -->
      <div v-if="distanceOptions.length > 1 || ageGroupOptions.length > 1" class="records-filters">
        <label v-if="distanceOptions.length > 1" class="records-filter">
          <span>{{ headers[4] }}</span>
          <select v-model="selectedDistance">
            <option value="">All</option>
            <option v-for="option in distanceOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
          </select>
        </label>
        <label v-if="ageGroupOptions.length > 1" class="records-filter">
          <span>{{ headers[6] }}</span>
          <select v-model="selectedAgeGroup">
            <option value="">All</option>
            <option v-for="option in ageGroupOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
          </select>
        </label>
        <button
          v-if="selectedDistance || selectedAgeGroup"
          type="button"
          class="btn btn-secondary"
          @click="clearFilters"
        >
          Clear filters
        </button>
      </div>

      <DataTable
        v-if="pageRows.length"
        :data="rows"
        :columns="columns"
        :options="options"
        class="display records-table"
      />
      <p v-else-if="!isLoaded" class="text-gray-500 dark:text-gray-400">
        Loading records...
      </p>
      <p v-else class="text-gray-500 dark:text-gray-400">
        No records found for this table filter.
      </p>
      <template #fallback>
        <p class="text-gray-500 dark:text-gray-400">Loading records...</p>
      </template>
    </ClientOnly>
  </div>
</template>

<style scoped>
:deep(.records-table) {
  width: 100% !important;
}

.records-filters {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 12px 16px;
  margin-bottom: 16px;
}

.records-filter {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--ink-2);
}

.records-filter select {
  min-width: 160px;
  height: 40px;
  padding: 0 12px;
  border: 1px solid color-mix(in srgb, var(--ink) 20%, transparent);
  border-radius: 8px;
  background-color: var(--surface);
  color: var(--ink);
  font-size: 0.875rem;
  font-weight: 400;
  cursor: pointer;
}

/* Native option lists follow the site's colour mode rather than the system's. */
.dark .records-filter select {
  color-scheme: dark;
}
</style>
