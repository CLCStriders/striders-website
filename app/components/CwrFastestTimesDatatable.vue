<script setup lang="ts">
import DataTable from 'datatables.net-vue3'
import type { Config } from 'datatables.net'

type FastestRow = [string, string, string, string, string, string, string]

const columns = [
  { title: 'Leg' },
  { title: 'Name' },
  { title: 'Time' },
  { title: 'Distance' },
  { title: 'Start' },
  { title: 'Finish' },
  { title: 'Date' },
]

const menRows: FastestRow[] = [
  ['1', 'Nick Barry', '1:16:56', '12 mi', 'Chipping Campden', 'Stanway House', '30/06/2018'],
  ['2', 'Tom Kabala', '1:28:40', '11.9 mi', 'Stanway House', 'Cleeve Common', '29/06/2019'],
  ['3', 'Andy Jones', '58:40', '8.2 mi', 'Cleeve Common', 'Seven Springs', '27/06/2015'],
  ['4', 'Chris Driskell', '1:28:57', '12.7 mi', 'Seven Springs', 'Cranham Corner', '30/06/2012'],
  ['5', 'Nick Barry', '1:15:39', '11.7 mi', 'Cranham Corner', 'Ebley Mill', '24/06/2017'],
  ['6', 'Chris Driskell', '1:06:14', '8.8 mi', 'Dudbridge', 'Dursley', '25/06/2011'],
  ['7', 'Jon Howes', '56:41', '7.2 mi', 'Dursley', 'Wotton U Edge', '28/06/2014'],
  ['8', 'Chris Driskell', '1:30:07', '12 mi', 'Wotton U Edge', 'Old Sodbury', '24/06/2017'],
  ['9', 'Nick Barry', '1:04:35', '9.2 mi', 'Old Sodbury', 'Cold Ashton', '25/06/2016'],
  ['10', 'Max Harrison-Tosatto', '1:06:16', '9.8 mi', 'Cold Ashton', 'Bath Victoria Park', '06/07/2023'],
]

const womenRows: FastestRow[] = [
  ['1', 'Rachael Cary', '1:31:01', '12 mi', 'Chipping Campden', 'Stanway House', '27/06/2015'],
  ['2', 'Liza Barry', '1:39:28', '11.5 mi', 'Stanway House', 'Cleeve Common', '29/06/2013'],
  ['3', 'Alice Johnston', '1:10:06', '8.2 mi', 'Cleeve Common', 'Seven Springs', '29/06/2013'],
  ['4', 'Liza Bradshaw', '1:35:14', '12.2 mi', 'Seven Springs', 'Cranham Corner', '02/07/2022'],
  ['5', 'Liza Barry', '1:27:22', '11.7 mi', 'Cranham Corner', 'Ebley Mill', '25/06/2016'],
  ['6', 'Liza Barry', '1:09:36', '8.8 mi', 'Dudbridge', 'Dursley', '27/06/2015'],
  ['7', 'Katie Truslove', '59:14', '7.2 mi', 'Dursley', 'Wotton U Edge', '27/06/2015'],
  ['8', 'Liza Barry', '1:33:52', '12 mi', 'Wotton U Edge', 'Old Sodbury', '25/06/2011'],
  ['9', 'Katie Truslove', '1:12:21', '9.2 mi', 'Old Sodbury', 'Cold Ashton', '25/06/2016'],
  ['10', 'Helen Knight', '1:12:09', '8.9 mi', 'Cold Ashton', 'Bath Victoria Park', '03/07/2021'],
]

const options: Config = {
  order: [[0, 'asc'] as [number, 'asc' | 'desc']],
  responsive: true,
  autoWidth: false,
  deferRender: true,
  paging: false,
  searching: false,
  info: false,
  columnDefs: [
    { targets: 0, className: 'all dt-nowrap', responsivePriority: 1 },
    { targets: 1, className: 'all dt-nowrap', responsivePriority: 2 },
    { targets: [2, 3, 6], className: 'dt-nowrap', responsivePriority: 3 },
    { targets: [4, 5], className: 'dt-wrap', responsivePriority: 4 },
  ],
}
</script>

<template>
  <div class="not-prose mt-4 space-y-6">
    <ClientOnly>
      <section class="space-y-2">
        <h5 class="text-base font-semibold">Men</h5>
        <DataTable :data="menRows" :columns="columns" :options="options" class="display cwr-fastest-table" />
      </section>

      <section class="space-y-2">
        <h5 class="text-base font-semibold">Women</h5>
        <DataTable :data="womenRows" :columns="columns" :options="options" class="display cwr-fastest-table" />
      </section>

      <template #fallback>
        <p class="text-gray-500 dark:text-gray-400">Loading fastest times...</p>
      </template>
    </ClientOnly>
  </div>
</template>

<style scoped>
:deep(.cwr-fastest-table) {
  width: 100% !important;
}
</style>
