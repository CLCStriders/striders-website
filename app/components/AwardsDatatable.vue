<script setup lang="ts">
import { onMounted } from 'vue'
import DataTable from 'datatables.net-vue3'
import type { Config } from 'datatables.net'
import { parseCsvText } from '../utils/csv'

const rows = ref<string[][]>([])
const columns = ref<Array<{ title: string }>>([])
const loadError = ref('')

const options = computed<Config>(() => {
  const columnDefs: NonNullable<Config['columnDefs']> = [
    // Keep award title and first year column visible at all widths.
    { targets: 0, className: 'all dt-wrap', responsivePriority: 1 },
    { targets: 1, className: 'all dt-nowrap', responsivePriority: 2 },
  ]

  // Show more year columns as screen width increases.
  const remainingYearTargets = columns.value
    .map((_, index) => index)
    .filter((index) => index >= 2)

  remainingYearTargets.forEach((target, orderOffset) => {
    columnDefs.push({
      targets: target,
      className: 'dt-nowrap',
      responsivePriority: 10 + orderOffset,
    })
  })

  return {
    responsive: true,
    autoWidth: false,
    deferRender: true,
    pageLength: 25,
    columnDefs,
  }
})

onMounted(async () => {
  try {
    const response = await fetch('/data/awards.csv')
    if (!response.ok) {
      throw new Error(`Failed to load awards.csv (${response.status})`)
    }

    const csvText = await response.text()
    const parsed = parseCsvText(csvText)

    columns.value = parsed.headers.map((header) => ({ title: header }))
    rows.value = parsed.rows
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : 'Failed to load awards table.'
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
        class="display awards-table"
      />
      <p v-else class="text-gray-500 dark:text-gray-400">
        Loading awards...
      </p>
      <template #fallback>
        <p class="text-gray-500 dark:text-gray-400">Loading awards...</p>
      </template>
    </ClientOnly>
  </div>
</template>

<style scoped>
:deep(.awards-table) {
  width: 100% !important;
}
</style>
