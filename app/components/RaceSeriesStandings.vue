<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, watch } from 'vue'
import DataTable from 'datatables.net-vue3'
import type { Config } from 'datatables.net'
import { parseCsvText } from '../utils/csv'

interface TableGroup {
  label: string
  categories: string[]
}

interface ResponsiveColumnInfo {
  columnIndex: number
  hidden: boolean
  title: string
  data: unknown
}

interface ResponsiveConfig {
  details?: {
    renderer?: (
      api: unknown,
      rowIdx: number,
      columns: ResponsiveColumnInfo[],
    ) => string | false
  }
}

interface Props {
  edition?: string | number
}

const props = withDefaults(defineProps<Props>(), {
  edition: '2024',
})

const edition = computed(() => String(props.edition))

const headers = ref<string[]>([])
const allRows = ref<string[][]>([])
const loadError = ref('')
const tableHost = ref<HTMLElement | null>(null)
const collapseRaceColumns = ref(false)

const headerLabelOverrides: Record<string, string> = {
  bourton10k: 'Bourton 10k',
  bristol: 'Bristol 5k',
  berkeley: 'Berkeley 10k',
  bourton1mile: 'Bourton 1 Mile',
  bourtonmile: 'Bourton Mile',
  cleeve: 'Cleeve Cloud Cuckoo',
  midsummer: 'Midsummer Open 1-Mile',
  haresfield: 'Haresfield 5k',
  bugatti: 'Bugatti 10k',
  cheltenhamhalf: 'Cheltenham Half',
  angels: 'Angels 10k',
  stroudhalf: 'Stroud Half',
  stroud: 'Stroud Half',
  glosxc: 'Glos League XC',
  countychamps: 'County Champs 3k',
  cirencester: 'Cirencester Park 10k',
  frampton: 'Frampton 10k',
  woodchester: 'Woodchester Trail Challenge',
  participationbonus: 'Participation bonus',
  lindafranks: 'Linda Franks',
  cleevewold: 'Cleevewold',
  cloudcuckoo: 'Cloud Cuckoo',
  parkrun: 'parkrun',
  meteormile: 'Meteor Mile',
  cranham: 'Cranham',
}

const formatHeader = (header: string) => {
  const normalized = header.trim()
  if (headerLabelOverrides[normalized]) {
    return headerLabelOverrides[normalized]
  }

  return normalized
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/([A-Za-z])(\d)/g, '$1 $2')
    .replace(/(\d)([A-Za-z])/g, '$1 $2')
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

const csvFile = computed(() => {
  if (edition.value === '2025') {
    return 'raceseries2025.csv'
  }

  if (edition.value === '2026') {
    return 'raceseries2026.csv'
  }

  return 'raceseries2024.csv'
})

const groups = computed<TableGroup[]>(() => {
  if (edition.value === '2025' || edition.value === '2026') {
    return [
      { label: 'Male Open', categories: ['MO'] },
      { label: 'Female Open', categories: ['FO', 'LO'] },
      { label: 'Age graded', categories: ['AG'] },
    ]
  }

  return [
    { label: 'Male Open', categories: ['MO'] },
    { label: 'Female Open', categories: ['FO', 'LO'] },
    { label: 'Male Vet 40-49', categories: ['MV40'] },
    { label: 'Female Vet 40-49', categories: ['FV40'] },
    { label: 'Male Vet 50-59', categories: ['MV50'] },
    { label: 'Female Vet 50-59', categories: ['FV50'] },
    { label: 'Male Vet 60-69', categories: ['MV60'] },
    { label: 'Female Vet 60-69', categories: ['FV60'] },
    { label: 'Male Vet 70-79', categories: ['MV70'] },
    { label: 'Female Vet 70-79', categories: ['FV70'] },
  ]
})

const columns = computed(() => headers.value.map((header) => ({ title: formatHeader(header) })))

const tableSections = computed(() => {
  return groups.value
    .map((group) => ({
      label: group.label,
      rows: allRows.value.filter((row) => group.categories.includes((row[1] || '').trim().toUpperCase())),
    }))
    .filter((section) => section.rows.length > 0)
})

const parseLeadingNumber = (value: unknown): number | null => {
  const text = String(value ?? '').trim()
  const match = text.match(/^-?\d+(?:\.\d+)?/)

  if (!match) {
    return null
  }

  const parsed = Number(match[0])
  return Number.isFinite(parsed) ? parsed : null
}

const escapeHtml = (value: string) => {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

const hasCollapsedValue = (value: unknown) => {
  const raw = String(value ?? '')
  const plainText = raw
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .trim()

  return plainText.length > 0
}

const responsiveDetailsRenderer: NonNullable<NonNullable<ResponsiveConfig['details']>['renderer']> = (
  _api,
  _rowIdx,
  columns,
) => {
  const items = columns
    .filter((column) => column.hidden && hasCollapsedValue(column.data))
    .map((column) => {
      return `<li data-dtr-index="${column.columnIndex}"><span class="dtr-title">${escapeHtml(column.title)}</span><span class="dtr-data">${String(column.data ?? '')}</span></li>`
    })
    .join('')

  return items ? `<ul class="dtr-details">${items}</ul>` : false
}

const getKeyColumnIndexes = () => {
  const nameIndex = headers.value.findIndex((header) => header === 'Name')
  const totalIndex = headers.value.findIndex((header) => header.toLowerCase() === 'total')
  const rankIndex = headers.value.findIndex((header) => header.toLowerCase() === 'rank')
  const averageIndex = headers.value.findIndex((header) => header.toLowerCase() === 'average')

  return { nameIndex, totalIndex, rankIndex, averageIndex }
}

const updateRaceColumnMode = () => {
  if (!import.meta.client) {
    return
  }

  const { nameIndex, totalIndex, rankIndex, averageIndex } = getKeyColumnIndexes()
  const protectedIndexes = new Set<number>([1, nameIndex, totalIndex, rankIndex, averageIndex].filter((value) => value >= 0))
  const raceColumnCount = headers.value.filter((_, index) => !protectedIndexes.has(index)).length

  // Conservative threshold so race columns appear only when there is enough room for all of them.
  const minimumWidthForAllRaceColumns = 560 + raceColumnCount * 56
  const availableWidth = tableHost.value?.clientWidth || window.innerWidth

  collapseRaceColumns.value = availableWidth < minimumWidthForAllRaceColumns
}

const options = computed<Config>(() => {
  const { nameIndex, totalIndex, rankIndex, averageIndex } = getKeyColumnIndexes()
  const is2024Edition = edition.value === '2024'

  const columnDefs: NonNullable<Config['columnDefs']> = [
    { targets: 1, visible: false, searchable: false },
  ]

  const priorityTargets = new Set<number>([1])

  if (nameIndex >= 0) {
    columnDefs.push({ targets: nameIndex, className: 'all dt-nowrap', responsivePriority: 1 })
    priorityTargets.add(nameIndex)
  }

  if (totalIndex >= 0) {
    columnDefs.push({
      targets: totalIndex,
      className: 'all dt-nowrap',
      responsivePriority: 2,
      render: (data, type) => {
        if (type === 'sort' || type === 'type') {
          const parsed = parseLeadingNumber(data)
          // Keep null/blank totals at the bottom for either sort direction.
          if (parsed === null) {
            return is2024Edition ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY
          }

          return parsed
        }

        return data
      },
    })
    priorityTargets.add(totalIndex)
  }

  if (rankIndex >= 0) {
    columnDefs.push({
      targets: rankIndex,
      className: 'all dt-nowrap',
      responsivePriority: 3,
      render: (data, type) => {
        if (type === 'sort' || type === 'type') {
          const parsed = parseLeadingNumber(data)
          // Ascending sort: null/blank ranks should sort to the bottom.
          return parsed === null ? Number.POSITIVE_INFINITY : parsed
        }

        return data
      },
    })
    priorityTargets.add(rankIndex)
  }

  if (averageIndex >= 0) {
    columnDefs.push({
      targets: averageIndex,
      className: 'dt-nowrap',
      responsivePriority: 4,
      render: (data, type) => {
        if (type === 'sort' || type === 'type') {
          const parsed = parseLeadingNumber(data)
          // Ascending sort: null/blank averages should sort to the bottom.
          return parsed === null ? Number.POSITIVE_INFINITY : parsed
        }

        return data
      },
    })
    priorityTargets.add(averageIndex)
  }

  // Ensure all remaining race columns collapse before Name/Total/Rank.
  headers.value
    .map((_, index) => index)
    .filter((index) => !priorityTargets.has(index))
    .forEach((target, offset) => {
      const raceClass = collapseRaceColumns.value ? 'none dt-nowrap race-col' : 'dt-nowrap race-col'
      columnDefs.push({
        targets: target,
        className: raceClass,
        responsivePriority: 100 + offset,
      })
    })

  const order: NonNullable<Config['order']> = []
  if (is2024Edition) {
    if (rankIndex >= 0) {
      order.push([rankIndex, 'asc'] as [number, 'asc' | 'desc'])
    }
    if (averageIndex >= 0) {
      order.push([averageIndex, 'asc'] as [number, 'asc' | 'desc'])
    }
    if (totalIndex >= 0) {
      order.push([totalIndex, 'desc'] as [number, 'asc' | 'desc'])
    }
  } else {
    if (rankIndex >= 0) {
      order.push([rankIndex, 'asc'] as [number, 'asc' | 'desc'])
    }
    if (totalIndex >= 0) {
      order.push([totalIndex, 'desc'] as [number, 'asc' | 'desc'])
    }
  }

  const responsiveConfig: ResponsiveConfig = {
    details: {
      renderer: responsiveDetailsRenderer,
    },
  }

  return {
    order,
    responsive: responsiveConfig as unknown as Config['responsive'],
    autoWidth: false,
    deferRender: true,
    pageLength: 25,
    columnDefs,
  }
})

const loadRows = async () => {
  try {
    const response = await fetch(`/data/${csvFile.value}`)
    if (!response.ok) {
      throw new Error(`Failed to load ${csvFile.value} (${response.status})`)
    }

    const csvText = await response.text()
    const parsed = parseCsvText(csvText)

    headers.value = parsed.headers
    allRows.value = parsed.rows
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : 'Failed to load race series data.'
  }
}

onMounted(() => {
  void loadRows()
  updateRaceColumnMode()

  if (import.meta.client) {
    window.addEventListener('resize', updateRaceColumnMode)
  }
})

watch(csvFile, () => {
  void loadRows()
})

watch(headers, async () => {
  await nextTick()
  updateRaceColumnMode()
})

onBeforeUnmount(() => {
  if (import.meta.client) {
    window.removeEventListener('resize', updateRaceColumnMode)
  }
})
</script>

<template>
  <div ref="tableHost" class="not-prose space-y-6 mt-4">
    <p v-if="loadError" class="text-red-600 dark:text-red-400">
      {{ loadError }}
    </p>

    <ClientOnly>
      <template v-if="tableSections.length">
        <section v-for="section in tableSections" :key="`${edition}-${section.label}`" class="space-y-2">
          <h4>{{ section.label }}</h4>
          <DataTable
            :key="`${edition}-${section.label}-${collapseRaceColumns ? 'collapsed-races' : 'inline-races'}`"
            :data="section.rows"
            :columns="columns"
            :options="options"
            class="display raceseries-table"
          />
        </section>
      </template>
      <p v-else class="text-gray-500 dark:text-gray-400">
        Loading race series standings...
      </p>
      <template #fallback>
        <p class="text-gray-500 dark:text-gray-400">Loading race series standings...</p>
      </template>
    </ClientOnly>
  </div>
</template>

<style scoped>
:deep(.raceseries-table) {
  width: 100% !important;
}

:deep(.raceseries-table.dataTable thead th),
:deep(.raceseries-table.dataTable tbody td) {
  border-right: 1px solid rgb(229 231 235 / 1) !important;
}

:deep(.raceseries-table.dataTable thead th:last-child),
:deep(.raceseries-table.dataTable tbody td:last-child) {
  border-right: none !important;
}

:deep(.raceseries-table.dataTable thead th.race-col) {
  writing-mode: vertical-rl;
  transform: rotate(180deg);
  text-align: left;
  vertical-align: bottom;
  white-space: nowrap;
  min-width: 2.25rem;
  padding: 0.5rem 0.35rem;
}

:deep(.raceseries-table.dataTable tbody td.race-col) {
  text-align: center;
}

:deep(.raceseries-table.dataTable > tbody > tr.child ul.dtr-details) {
  width: min(32rem, 100%);
  display: grid;
  row-gap: 0.15rem;
}

:deep(.raceseries-table.dataTable > tbody > tr.child ul.dtr-details > li) {
  display: grid !important;
  grid-template-columns: minmax(8.5rem, max-content) minmax(10rem, 1fr);
  column-gap: 1rem;
  align-items: baseline;
}

:deep(.raceseries-table.dataTable > tbody > tr.child ul.dtr-details > li .dtr-title) {
  display: block;
  text-align: left;
}

:deep(.raceseries-table.dataTable > tbody > tr.child ul.dtr-details > li .dtr-data) {
  display: block;
  justify-self: end;
  text-align: right !important;
  min-width: 8rem;
}
</style>
