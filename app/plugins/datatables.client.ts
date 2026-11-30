import DataTable from 'datatables.net-vue3'
import DataTablesCore from 'datatables.net-dt'
import 'datatables.net-dt/css/dataTables.dataTables.css'
import 'datatables.net-responsive-dt'
import 'datatables.net-responsive-dt/css/responsive.dataTables.css'

export default defineNuxtPlugin(() => {
  // Register DataTables core only on client to avoid SSR window/document errors.
  DataTable.use(DataTablesCore)
})
