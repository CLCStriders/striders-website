<script setup lang="ts">
import { onMounted } from 'vue'
import DataTable from 'datatables.net-vue3'
import type { Config } from 'datatables.net'
import { parseCsvText } from '../utils/csv'

type CwrRow = [
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
]

const rows = ref<CwrRow[]>([])
const loadError = ref('')

const columns = [
  { title: 'Leg' },
  { title: 'Leg search' },
  { title: 'Team' },
  { title: 'Category' },
  { title: 'Name' },
  { title: 'Name sort' },
  { title: 'Time (h:mm:ss)' },
  { title: 'Time sort' },
  { title: 'Distance (mi)' },
  { title: 'Start' },
  { title: 'Finish' },
  { title: 'Date' },
  { title: 'Date sort' },
]

const options: Config = {
  order: [[12, 'desc'] as [number, 'asc' | 'desc'], [0, 'asc'] as [number, 'asc' | 'desc']],
  responsive: true,
  autoWidth: false,
  deferRender: true,
  pageLength: 25,
  columnDefs: [
    { targets: [1, 5, 7, 12], visible: false },
    { targets: 0, className: 'all dt-nowrap', responsivePriority: 1 },
    { targets: 4, className: 'all dt-wrap', responsivePriority: 2 },
    { targets: 11, className: 'all dt-nowrap', responsivePriority: 3 },
    { targets: 2, className: 'dt-nowrap', responsivePriority: 4 },
    { targets: 6, className: 'dt-nowrap', responsivePriority: 6 },
    { targets: 8, className: 'dt-nowrap', responsivePriority: 7 },
    { targets: 3, className: 'dt-wrap', responsivePriority: 8 },
    { targets: [9, 10], className: 'dt-wrap', responsivePriority: 8 },
  ],
}

onMounted(async () => {
  try {
    const response = await fetch('/data/cwr.csv')
    if (!response.ok) {
      throw new Error(`Failed to load cwr.csv (${response.status})`)
    }

    const csvText = await response.text()
    const parsed = parseCsvText(csvText)

    rows.value = parsed.rows.map((values): CwrRow => [
      values[0] || '',
      values[1] || '',
      values[2] || '',
      values[3] || '',
      values[4] || '',
      values[5] || '',
      values[6] || '',
      values[7] || '',
      values[8] || '',
      values[9] || '',
      values[10] || '',
      values[11] || '',
      values[12] || '',
    ])
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : 'Failed to load CWR table.'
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
        class="display cwr-table"
      />
      <p v-else class="text-gray-500 dark:text-gray-400">
        Loading CWR results...
      </p>
      <template #fallback>
        <p class="text-gray-500 dark:text-gray-400">Loading CWR results...</p>
      </template>
    </ClientOnly>
  </div>
</template>

<style scoped>
:deep(.cwr-table) {
  width: 100% !important;
}
</style>
