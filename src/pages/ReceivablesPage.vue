<template>
  <div class="space-y-4">
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div>
        <h2 class="text-xl font-semibold text-slate-800">Piutang &amp; Peringatan Tagihan</h2>
        <p class="text-sm text-slate-500">Daftar pesanan dengan sisa tagihan &gt; 0 (belum lunas).</p>
      </div>
      <div class="flex items-center gap-2">
        <n-button secondary @click="exportReceivablesCsv">Export CSV</n-button>
        <n-button secondary @click="exportReceivablesPdf">Export PDF</n-button>
        <div class="bg-white rounded-xl border border-slate-200 px-4 py-2 text-right">
          <div class="text-xs text-slate-500">Total Piutang Aktif</div>
          <div class="text-lg font-bold text-rose-600">{{ formatRupiah(totalPiutang) }}</div>
        </div>
      </div>
    </div>

    <n-alert v-if="errorMessage" type="error" closable @close="errorMessage = ''">
      {{ errorMessage }}
    </n-alert>

    <n-alert v-if="infoMessage" type="success" closable @close="infoMessage = ''">
      {{ infoMessage }}
    </n-alert>

    <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <n-data-table
        :columns="columns"
        :data="unpaidOrders"
        :loading="loading"
        :scroll-x="1050"
        :pagination="{ pageSize: 15 }"
        size="small"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, h, onMounted, ref } from 'vue'
import { NAlert, NButton, NDataTable, NSpace, NTag, type DataTableColumns } from 'naive-ui'
import {
  calcSisaTagihan,
  calcStatusPembayaran,
  calcTotalDibayar,
  calcTotalTagihan,
  formatRupiah,
  formatTanggalID,
  todayWIB,
  type OrderItem,
} from '@/utils/orders'
import { exportToCsv, exportToPdf } from '@/utils/export'

const orders = ref<OrderItem[]>([])
const loading = ref(false)
const errorMessage = ref('')
const infoMessage = ref('')
const billingId = ref<number | null>(null)

const unpaidOrders = computed(() => {
  return orders.value
    .filter((o) => o.statusPengerjaan !== 'Batal' && calcSisaTagihan(o) > 0)
    .sort((a, b) => calcSisaTagihan(b) - calcSisaTagihan(a))
})

const totalPiutang = computed(() => {
  return unpaidOrders.value.reduce((sum, o) => sum + calcSisaTagihan(o), 0)
})

function buildWaMessage(row: OrderItem): string {
  const sisa = formatRupiah(calcSisaTagihan(row))
  const total = formatRupiah(calcTotalTagihan(row))
  const dibayar = formatRupiah(calcTotalDibayar(row))
  return [
    `Halo Kak ${row.namaKlien},`,
    `Mengingatkan untuk tagihan pesanan desain *${row.orderCode}* (${row.kategoriDesain} - ${row.detailPaket}):`,
    `- Total Tagihan: ${total}`,
    `- Sudah Dibayar: ${dibayar}`,
    `- Sisa Tagihan: *${sisa}*`,
    `Terima kasih banyak!`,
  ].join('\n')
}

async function copyWaTemplate(row: OrderItem) {
  try {
    await navigator.clipboard.writeText(buildWaMessage(row))
    infoMessage.value = `Template pesan WA untuk ${row.namaKlien} (${row.orderCode}) berhasil disalin.`
  } catch {
    errorMessage.value = 'Gagal menyalin ke clipboard.'
  }
}

async function markBilled(row: OrderItem) {
  billingId.value = row.id
  errorMessage.value = ''
  try {
    const res = await fetch(`/api/orders/${row.id}/mark-billed`, {
      method: 'POST',
      credentials: 'include',
    })
    const json = (await res.json()) as { data?: OrderItem; error?: { message?: string } }
    if (!res.ok) {
      errorMessage.value = json.error?.message || 'Gagal menandai sudah ditagih.'
      return
    }
    infoMessage.value = `${row.orderCode} ditandai sudah ditagih hari ini.`
    await fetchOrders()
  } catch {
    errorMessage.value = 'Gagal terhubung ke server.'
  } finally {
    billingId.value = null
  }
}

const columns: DataTableColumns<OrderItem> = [
  {
    title: 'Kode',
    key: 'orderCode',
    width: 125,
    render: (row) => h('span', { class: 'font-mono text-xs font-semibold text-slate-700' }, row.orderCode),
  },
  {
    title: 'Klien & Paket',
    key: 'namaKlien',
    minWidth: 200,
    render: (row) =>
      h('div', { class: 'space-y-0.5' }, [
        h('div', { class: 'font-medium text-slate-800' }, row.namaKlien),
        h('div', { class: 'text-xs text-slate-500' }, `${row.kategoriDesain} • ${row.detailPaket}`),
      ]),
  },
  {
    title: 'Total Tagihan',
    key: 'totalTagihan',
    width: 125,
    align: 'right',
    render: (row) => formatRupiah(calcTotalTagihan(row)),
  },
  {
    title: 'Dibayar',
    key: 'dibayar',
    width: 115,
    align: 'right',
    render: (row) => formatRupiah(calcTotalDibayar(row)),
  },
  {
    title: 'Sisa Tagihan',
    key: 'sisaTagihan',
    width: 130,
    align: 'right',
    render: (row) =>
      h('span', { class: 'font-semibold text-rose-600' }, formatRupiah(calcSisaTagihan(row))),
  },
  {
    title: 'Status Bayar',
    key: 'statusBayar',
    width: 110,
    render: (row) => {
      const status = calcStatusPembayaran(row)
      return h(
        NTag,
        { size: 'small', type: status === 'DP' ? 'warning' : 'error' },
        { default: () => status }
      )
    },
  },
  {
    title: 'Terakhir Ditagih',
    key: 'terakhirDitagih',
    width: 125,
    render: (row) => formatTanggalID(row.terakhirDitagih),
  },
  {
    title: 'Aksi',
    key: 'actions',
    width: 210,
    fixed: 'right',
    render: (row) =>
      h(NSpace, { size: 'small' }, {
        default: () => [
          h(
            NButton,
            { size: 'tiny', secondary: true, onClick: () => copyWaTemplate(row) },
            { default: () => 'Copy WA' }
          ),
          h(
            NButton,
            {
              size: 'tiny',
              type: 'primary',
              secondary: true,
              loading: billingId.value === row.id,
              onClick: () => markBilled(row),
            },
            { default: () => 'Tandai Ditagih' }
          ),
        ],
      }),
  },
]

async function fetchOrders() {
  loading.value = true
  errorMessage.value = ''
  try {
    const res = await fetch('/api/orders', { credentials: 'include' })
    const json = (await res.json()) as { data?: OrderItem[]; error?: { message?: string } }
    if (!res.ok) {
      errorMessage.value = json.error?.message || 'Gagal memuat data piutang.'
      return
    }
    orders.value = json.data ?? []
  } catch {
    errorMessage.value = 'Gagal terhubung ke server.'
  } finally {
    loading.value = false
  }
}

function exportReceivablesCsv() {
  const headers = ['Kode', 'Klien', 'Kategori', 'Total Tagihan', 'Dibayar', 'Sisa Tagihan', 'Status Bayar', 'Terakhir Ditagih']
  const rows = unpaidOrders.value.map((o) => [
    o.orderCode, o.namaKlien, o.kategoriDesain, calcTotalTagihan(o), calcTotalDibayar(o),
    calcSisaTagihan(o), calcStatusPembayaran(o), o.terakhirDitagih ?? '',
  ])
  exportToCsv(`piutang-${todayWIB()}.csv`, headers, rows)
}

function exportReceivablesPdf() {
  const headers = ['Kode', 'Klien', 'Total Tagihan', 'Dibayar', 'Sisa Tagihan', 'Status Bayar', 'Terakhir Ditagih']
  const rows = unpaidOrders.value.map((o) => [
    o.orderCode, o.namaKlien, formatRupiah(calcTotalTagihan(o)), formatRupiah(calcTotalDibayar(o)),
    formatRupiah(calcSisaTagihan(o)), calcStatusPembayaran(o), formatTanggalID(o.terakhirDitagih),
  ])
  exportToPdf('Daftar Piutang Aktif', `Total Piutang: ${formatRupiah(totalPiutang.value)}`, headers, rows)
}

onMounted(fetchOrders)
</script>
