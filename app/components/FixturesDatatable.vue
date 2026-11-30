<script setup lang="ts">
import { onMounted } from 'vue'
import DataTable from 'datatables.net-vue3'
import type { Config } from 'datatables.net'

type FixtureRow = [string, string, string, string, string, string]

const rows = ref<FixtureRow[]>([])
const loadError = ref('')

const columns = [
  { title: 'Date' },
  { title: 'Date sort' },
  { title: 'Race' },
  { title: 'Distance' },
  { title: 'Distance sort' },
  { title: 'Terrain' },
]

type FixturesConfig = Config & {
  responsive?: boolean
}

const options: FixturesConfig = {
  order: [[1, 'asc'] as [number, 'asc' | 'desc']],
  responsive: true,
  autoWidth: false,
  deferRender: true,
  pageLength: 25,
  columnDefs: [
    { targets: [1, 4], visible: false, searchable: false },
    { targets: 0, className: 'all dt-nowrap', orderData: [1] },
    // Race names wrap between words, never down to a few letters per line.
    { targets: 2, className: 'all dt-wrap-words' },
    // Distance and terrain are columns on screens wider than 768px. On phones they move
    // into each row's expandable details, so the race name gets the width.
    { targets: [3, 5], className: 'min-tablet-l' },
  ],
}

const parseCsvLine = (line: string): string[] => {
  const values: string[] = []
  let current = ''
  let inQuotes = false

  for (let i = 0; i < line.length; i++) {
    const char = line[i]

    if (char === '"') {
      const nextChar = line[i + 1]
      if (inQuotes && nextChar === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
      continue
    }

    if (char === ',' && !inQuotes) {
      values.push(current)
      current = ''
      continue
    }

    current += char
  }

  values.push(current)
  return values.map((value) => value.trim())
}

const toLocalIsoDate = (date: Date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

const getFixturesCutoffDate = () => {
  const today = new Date()
  return toLocalIsoDate(new Date(today.getFullYear(), today.getMonth() - 1, today.getDate()))
}

onMounted(async () => {
  try {
    const response = await fetch('/data/fixtures.csv')
    if (!response.ok) {
      throw new Error(`Failed to load fixtures.csv (${response.status})`)
    }

    const csvText = await response.text()
    const lines = csvText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0)

    if (lines.length < 2) {
      rows.value = []
      return
    }

    const cutoffDate = getFixturesCutoffDate()

    rows.value = lines
      .slice(1)
      .map((line) => parseCsvLine(line))
      .filter((values) => {
        const dateSort = values[1] || ''
        return dateSort >= cutoffDate
      })
      .map((line): FixtureRow => {
        return [
          line[0] || '',
          line[1] || '',
          line[2] || '',
          line[3] || '',
          line[4] || '',
          line[5] || '',
        ]
      })
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : 'Failed to load fixture table.'
  }
})
</script>

<template>
  <div class="not-prose mt-4">
    <p v-if="loadError" class="text-red-600 dark:text-red-400">
      {{ loadError }}
    </p>
    <ClientOnly>
      <DataTable
        v-if="rows.length"
        :data="rows"
        :columns="columns"
        :options="options"
        class="display fixtures-table"
      />
      <p v-else class="text-gray-500 dark:text-gray-400">
        Loading fixtures...
      </p>
      <template #fallback>
        <p class="text-gray-500 dark:text-gray-400">Loading fixtures...</p>
      </template>
    </ClientOnly>
  </div>
</template>

<style scoped>
:deep(.fixtures-table) {
  width: 100% !important;
}

:deep(.dt-container .dt-input) {
  border: 1px solid rgb(209 213 219 / 1);
  border-radius: 0.375rem;
  padding: 0.25rem 0.45rem;
}

:deep(.dt-container .dt-paging .dt-paging-button.current) {
  background: rgb(35 76 24 / 1);
  border-color: rgb(35 76 24 / 1);
  color: rgb(255 255 255 / 1) !important;
}

@media (max-width: 768px) {
  :deep(.dt-container .dt-layout-row) {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 0.5rem;
  }

  :deep(.dt-container .dt-search input) {
    margin-left: 0;
    width: 100%;
  }

  :deep(.dt-container .dt-paging) {
    justify-content: flex-start;
  }
}
</style>
