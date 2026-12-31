<template>
  <div class="space-y-4">
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div>
        <h2 class="text-xl font-semibold text-slate-800">Rekap Bulanan &amp; Kategori</h2>
        <p class="text-sm text-slate-500">Rekap omzet, kas diterima, dan piutang per bulan serta per kategori.</p>
      </div>
      <div class="flex items-center gap-2">
        <n-button size="small" secondary @click="exportRecapCsv">Export CSV</n-button>
        <n-button size="small" secondary @click="exportRecapPdf">Export PDF</n-button>
        <div class="w-36">
          <n-select
            v-model:value="selectedYear"
            :options="yearOptions"
            @update:value="fetchAll"
          />
        </div>
      </div>
    </div>

    <n-alert v-if="errorMessage" type="error" closable @close="errorMessage = ''">
      {{ errorMessage }}
    </n-alert>

    <n-tabs type="line" animated>
      <n-tab-pane name="monthly" tab="Bulanan - Tahunan">
        <div class="space-y-4 pt-2">
          <!-- Total Tahun Summary -->
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div class="bg-white rounded-xl border border-slate-200 p-3">
              <div class="text-xs text-slate-500">Total Order ({{ selectedYear }})</div>
              <div class="text-lg font-bold text-slate-800 mt-0.5">{{ totalTahun.jumlahOrder }}</div>
            </div>
            <div class="bg-white rounded-xl border border-slate-200 p-3">
              <div class="text-xs text-slate-500">Total Omzet</div>
              <div class="text-lg font-bold text-slate-800 mt-0.5">{{ formatRupiah(totalTahun.omzet) }}</div>
            </div>
            <div class="bg-white rounded-xl border border-slate-200 p-3">
              <div class="text-xs text-slate-500">Total Kas Diterima</div>
              <div class="text-lg font-bold text-emerald-600 mt-0.5">{{ formatRupiah(totalTahun.kasDiterima) }}</div>
            </div>
            <div class="bg-white rounded-xl border border-slate-200 p-3">
              <div class="text-xs text-slate-500">Total Piutang</div>
              <div class="text-lg font-bold text-rose-600 mt-0.5">{{ formatRupiah(totalTahun.piutang) }}</div>
            </div>
          </div>

          <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <n-data-table
              :columns="monthlyColumns"
              :data="months"
              :loading="loading"
              size="small"
            />
          </div>
        </div>
      </n-tab-pane>

      <n-tab-pane name="categories" tab="Per Kategori">
        <div class="pt-2 bg-white rounded-xl border border-slate-200 overflow-hidden">
          <n-data-table
            :columns="categoryColumns"
            :data="categories"
            :loading="loading"
            size="small"
          />
        </div>
      </n-tab-pane>
    </n-tabs>
  </div>
</template>

<script setup lang="ts">
import { computed, h, onMounted, reactive, ref } from 'vue'
import { NAlert, NButton, NDataTable, NSelect, NTabPane, NTabs, type DataTableColumns } from 'naive-ui'
import { formatRupiah, todayWIB } from '@/utils/orders'
import { exportToCsv, exportToPdf } from '@/utils/export'

interface MonthlyRow {
  month: string
  label: string
  jumlahOrder: number
  omzet: number
  kasDiterima: number
  piutang: number
}

interface CategoryRow {
  kategori: string
  jumlahOrder: number
  omzet: number
  kasDiterima: number
  piutang: number
  persentase: number
}

const selectedYear = ref(todayWIB().slice(0, 4))
const availableYears = ref<string[]>([selectedYear.value])
const loading = ref(false)
const errorMessage = ref('')

const months = ref<MonthlyRow[]>([])
const categories = ref<CategoryRow[]>([])
const totalTahun = reactive({
  jumlahOrder: 0,
  omzet: 0,
  kasDiterima: 0,
  piutang: 0,
})

const yearOptions = computed(() => availableYears.value.map((y) => ({ label: y, value: y })))

const monthlyColumns: DataTableColumns<MonthlyRow> = [
  { title: 'Bulan', key: 'label', width: 100 },
  { title: 'Jumlah Order', key: 'jumlahOrder', width: 120, align: 'right' },
  {
    title: 'Omzet',
    key: 'omzet',
    align: 'right',
    render: (row) => formatRupiah(row.omzet),
  },
  {
    title: 'Kas Diterima',
    key: 'kasDiterima',
    align: 'right',
    render: (row) => h('span', { class: 'text-emerald-600 font-medium' }, formatRupiah(row.kasDiterima)),
  },
  {
    title: 'Piutang',
    key: 'piutang',
    align: 'right',
    render: (row) => h('span', { class: row.piutang > 0 ? 'text-rose-600 font-medium' : 'text-slate-400' }, formatRupiah(row.piutang)),
  },
]

const categoryColumns: DataTableColumns<CategoryRow> = [
  { title: 'Kategori', key: 'kategori' },
  { title: 'Jumlah Order', key: 'jumlahOrder', width: 120, align: 'right' },
  {
    title: 'Omzet',
    key: 'omzet',
    align: 'right',
    render: (row) => formatRupiah(row.omzet),
  },
  {
    title: 'Kas Diterima',
    key: 'kasDiterima',
    align: 'right',
    render: (row) => formatRupiah(row.kasDiterima),
  },
  {
    title: 'Piutang',
    key: 'piutang',
    align: 'right',
    render: (row) => formatRupiah(row.piutang),
  },
  {
    title: 'Kontribusi (%)',
    key: 'persentase',
    width: 140,
    align: 'right',
    render: (row) => `${row.persentase}%`,
  },
]

async function fetchAll() {
  loading.value = true
  errorMessage.value = ''
  try {
    const [mRes, cRes] = await Promise.all([
      fetch(`/api/stats/monthly?year=${selectedYear.value}`, { credentials: 'include' }),
      fetch(`/api/stats/categories?year=${selectedYear.value}`, { credentials: 'include' }),
    ])
    const mJson = (await mRes.json()) as {
      data?: { availableYears?: string[]; months?: MonthlyRow[]; totalTahun?: typeof totalTahun }
      error?: { message?: string }
    }
    const cJson = (await cRes.json()) as {
      data?: { categories?: CategoryRow[] }
      error?: { message?: string }
    }

    if (!mRes.ok || !cRes.ok) {
      errorMessage.value = mJson.error?.message || cJson.error?.message || 'Gagal memuat data rekap.'
      return
    }

    availableYears.value = mJson.data?.availableYears ?? [selectedYear.value]
    months.value = mJson.data?.months ?? []
    Object.assign(totalTahun, mJson.data?.totalTahun ?? { jumlahOrder: 0, omzet: 0, kasDiterima: 0, piutang: 0 })
    categories.value = cJson.data?.categories ?? []
  } catch {
    errorMessage.value = 'Gagal terhubung ke server.'
  } finally {
    loading.value = false
  }
}

function exportRecapCsv() {
  const headers = ['Bulan', 'Jumlah Order', 'Omzet', 'Kas Diterima', 'Piutang']
  const rows = months.value.map((m) => [m.label, m.jumlahOrder, m.omzet, m.kasDiterima, m.piutang])
  rows.push(['TOTAL TAHUN', totalTahun.jumlahOrder, totalTahun.omzet, totalTahun.kasDiterima, totalTahun.piutang])
  exportToCsv(`rekap-bulanan-${selectedYear.value}.csv`, headers, rows)
}

function exportRecapPdf() {
  const headers = ['Bulan', 'Jumlah Order', 'Omzet', 'Kas Diterima', 'Piutang']
  const rows = months.value.map((m) => [
    m.label, m.jumlahOrder, formatRupiah(m.omzet), formatRupiah(m.kasDiterima), formatRupiah(m.piutang),
  ])
  rows.push([
    'TOTAL TAHUN', totalTahun.jumlahOrder, formatRupiah(totalTahun.omzet),
    formatRupiah(totalTahun.kasDiterima), formatRupiah(totalTahun.piutang),
  ])
  exportToPdf(`Rekap Bulanan ${selectedYear.value}`, `Total Omzet: ${formatRupiah(totalTahun.omzet)}`, headers, rows)
}

onMounted(fetchAll)
</script>
