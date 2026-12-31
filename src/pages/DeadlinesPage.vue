<template>
  <div class="space-y-4">
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div>
        <h2 class="text-xl font-semibold text-slate-800">Monitor Deadline</h2>
        <p class="text-sm text-slate-500">Daftar pesanan diurutkan berdasarkan deadline terdekat.</p>
      </div>
      <n-radio-group v-model:value="filterMode" size="small">
        <n-radio-button value="active">Projek Aktif</n-radio-button>
        <n-radio-button value="all">Semua</n-radio-button>
      </n-radio-group>
    </div>

    <n-alert v-if="errorMessage" type="error" closable @close="errorMessage = ''">
      {{ errorMessage }}
    </n-alert>

    <!-- Summary Badges -->
    <div class="grid grid-cols-3 gap-3">
      <div class="bg-white rounded-xl border border-slate-200 p-3">
        <div class="text-xs text-slate-500">Overdue</div>
        <div class="text-xl font-bold text-rose-600 mt-0.5">{{ counts.overdue }}</div>
      </div>
      <div class="bg-white rounded-xl border border-slate-200 p-3">
        <div class="text-xs text-slate-500">Hari Ini</div>
        <div class="text-xl font-bold text-amber-600 mt-0.5">{{ counts.today }}</div>
      </div>
      <div class="bg-white rounded-xl border border-slate-200 p-3">
        <div class="text-xs text-slate-500">Due Soon (1-3 Hari)</div>
        <div class="text-xl font-bold text-amber-500 mt-0.5">{{ counts.dueSoon }}</div>
      </div>
    </div>

    <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <n-data-table
        :columns="columns"
        :data="filteredOrders"
        :loading="loading"
        :scroll-x="900"
        :pagination="{ pageSize: 15 }"
        size="small"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, h, onMounted, ref } from 'vue'
import { NAlert, NDataTable, NRadioButton, NRadioGroup, NTag, type DataTableColumns } from 'naive-ui'
import {
  calcDeadlineInfo,
  calcStatusPembayaran,
  formatTanggalID,
  type OrderItem,
} from '@/utils/orders'

const orders = ref<OrderItem[]>([])
const loading = ref(false)
const errorMessage = ref('')
const filterMode = ref<'active' | 'all'>('active')

function isActiveOrder(o: OrderItem): boolean {
  return (
    o.statusPengerjaan === 'On-going' ||
    o.statusPengerjaan === 'Revisi' ||
    o.statusPengerjaan === 'Menunggu Pembayaran'
  )
}

const filteredOrders = computed(() => {
  const list = filterMode.value === 'active'
    ? orders.value.filter(isActiveOrder)
    : orders.value
  return [...list].sort((a, b) => a.deadline.localeCompare(b.deadline))
})

const counts = computed(() => {
  let overdue = 0
  let today = 0
  let dueSoon = 0
  for (const o of orders.value.filter(isActiveOrder)) {
    const info = calcDeadlineInfo(o)
    if (info.sisaHari < 0) overdue += 1
    else if (info.sisaHari === 0) today += 1
    else if (info.sisaHari <= 3) dueSoon += 1
  }
  return { overdue, today, dueSoon }
})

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
    minWidth: 220,
    render: (row) =>
      h('div', { class: 'space-y-0.5' }, [
        h('div', { class: 'font-medium text-slate-800' }, row.namaKlien),
        h('div', { class: 'text-xs text-slate-500' }, `${row.kategoriDesain} • ${row.detailPaket}`),
      ]),
  },
  {
    title: 'Deadline',
    key: 'deadline',
    width: 120,
    render: (row) => formatTanggalID(row.deadline),
  },
  {
    title: 'Status Deadline',
    key: 'statusDeadline',
    width: 140,
    render: (row) => {
      const info = calcDeadlineInfo(row)
      return h(NTag, { size: 'small', type: info.tagType }, { default: () => info.label })
    },
  },
  {
    title: 'Pengerjaan',
    key: 'statusPengerjaan',
    width: 140,
    render: (row) => h(NTag, { size: 'small', bordered: false }, { default: () => row.statusPengerjaan }),
  },
  {
    title: 'Status Bayar',
    key: 'statusBayar',
    width: 120,
    render: (row) => calcStatusPembayaran(row),
  },
]

async function fetchOrders() {
  loading.value = true
  errorMessage.value = ''
  try {
    const res = await fetch('/api/orders', { credentials: 'include' })
    const json = (await res.json()) as { data?: OrderItem[]; error?: { message?: string } }
    if (!res.ok) {
      errorMessage.value = json.error?.message || 'Gagal memuat data deadline.'
      return
    }
    orders.value = json.data ?? []
  } catch {
    errorMessage.value = 'Gagal terhubung ke server.'
  } finally {
    loading.value = false
  }
}

onMounted(fetchOrders)
</script>
