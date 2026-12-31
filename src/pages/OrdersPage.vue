<template>
  <div class="space-y-4">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div>
        <h2 class="text-xl font-semibold text-slate-800">Rekap Pesanan</h2>
        <p class="text-sm text-slate-500">Kelola pesanan desain, pembayaran, dan deadline.</p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <n-button secondary @click="handleExportCsv">Export CSV</n-button>
        <n-button secondary @click="handleExportPdf">Export PDF</n-button>
        <n-button type="primary" @click="openCreateModal">
          + Tambah Pesanan
        </n-button>
      </div>
    </div>

    <n-alert v-if="errorMessage" type="error" closable @close="errorMessage = ''">
      {{ errorMessage }}
    </n-alert>

    <!-- Filter & Search Bar -->
    <div class="bg-white rounded-xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
      <n-input
        v-model:value="searchQuery"
        placeholder="Cari klien / kode / paket..."
        clearable
      />
      <n-select
        v-model:value="filterKategori"
        :options="kategoriFilterOptions"
        placeholder="Semua Kategori"
        clearable
      />
      <n-select
        v-model:value="filterStatusPengerjaan"
        :options="statusPengerjaanFilterOptions"
        placeholder="Status Pengerjaan"
        clearable
      />
      <n-select
        v-model:value="filterStatusBayar"
        :options="statusBayarFilterOptions"
        placeholder="Status Bayar"
        clearable
      />
      <n-select
        v-model:value="filterBulan"
        :options="bulanFilterOptions"
        placeholder="Semua Bulan"
        clearable
      />
      <n-select
        v-model:value="sortBy"
        :options="sortOptions"
        placeholder="Urutkan"
      />
    </div>

    <!-- Orders Table -->
    <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <n-data-table
        :columns="columns"
        :data="filteredOrders"
        :loading="loading"
        :scroll-x="1850"
        :pagination="{ pageSize: 15 }"
        size="small"
      />
    </div>

    <!-- Create / Edit Modal -->
    <n-modal
      v-model:show="showModal"
      preset="card"
      :title="editingId ? 'Edit Pesanan' : 'Tambah Pesanan Baru'"
      class="max-w-2xl"
      :mask-closable="false"
    >
      <form class="space-y-4" @submit.prevent="handleSubmit">
        <n-alert v-if="formError" type="error" :bordered="false">
          {{ formError }}
        </n-alert>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-medium text-slate-600 mb-1">Tanggal Masuk *</label>
            <input
              v-model="form.tanggalMasuk"
              type="date"
              required
              class="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-600 mb-1">Deadline *</label>
            <input
              v-model="form.deadline"
              type="date"
              required
              class="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-medium text-slate-600 mb-1">Nama Klien *</label>
            <n-input v-model:value="form.namaKlien" placeholder="Contoh: Toko Kopi Jaya" />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-600 mb-1">Kategori Desain *</label>
            <n-select
              v-model:value="form.kategoriDesain"
              :options="kategoriOptions"
              filterable
              tag
              placeholder="Pilih atau ketik kategori"
            />
          </div>
        </div>

        <div>
          <label class="block text-xs font-medium text-slate-600 mb-1">Detail Paket / Pekerjaan *</label>
          <n-input
            v-model:value="form.detailPaket"
            type="textarea"
            :rows="2"
            placeholder="Contoh: Logo utama + 3 revisi + file master"
          />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-medium text-slate-600 mb-1">Status Pengerjaan</label>
            <n-select
              v-model:value="form.statusPengerjaan"
              :options="statusPengerjaanOptions"
            />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-600 mb-1">Metode Bayar</label>
            <n-select
              v-model:value="form.metodeBayar"
              :options="metodeBayarOptions"
              clearable
              filterable
              tag
              placeholder="Pilih metode bayar"
            />
          </div>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label class="block text-xs font-medium text-slate-600 mb-1">Harga Dasar (Rp) *</label>
            <n-input-number
              v-model:value="form.hargaDasar"
              :min="0"
              :step="10000"
              class="w-full"
            />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-600 mb-1">Rush Fee (Rp)</label>
            <n-input-number
              v-model:value="form.tambahanRushFee"
              :min="0"
              :step="10000"
              class="w-full"
            />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-600 mb-1">DP Dibayar (Rp)</label>
            <n-input-number
              v-model:value="form.dpDibayar"
              :min="0"
              :step="10000"
              class="w-full"
            />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-600 mb-1">Pelunasan (Rp)</label>
            <n-input-number
              v-model:value="form.pelunasanDibayar"
              :min="0"
              :step="10000"
              class="w-full"
            />
          </div>
        </div>

        <!-- Live Calculation Summary -->
        <div class="bg-slate-50 rounded-lg border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-2 text-sm">
          <div>
            <span class="text-slate-500">Total Tagihan:</span>
            <span class="font-semibold text-slate-800 ml-1">{{ formatRupiah(previewTotal) }}</span>
          </div>
          <div>
            <span class="text-slate-500">Sisa Tagihan:</span>
            <span class="font-semibold text-slate-800 ml-1">{{ formatRupiah(previewSisa) }}</span>
          </div>
          <div>
            <span class="text-slate-500 mr-1">Status Bayar:</span>
            <n-tag size="small" :type="statusBayarTagType(previewStatusBayar)">
              {{ previewStatusBayar }}
            </n-tag>
          </div>
        </div>

        <div>
          <label class="block text-xs font-medium text-slate-600 mb-1">Catatan</label>
          <n-input
            v-model:value="form.catatan"
            type="textarea"
            :rows="2"
            placeholder="Catatan tambahan (opsional)"
          />
        </div>

        <div class="flex justify-end gap-2 pt-2">
          <n-button @click="showModal = false">Batal</n-button>
          <n-button type="primary" attr-type="submit" :loading="saving">
            {{ editingId ? 'Simpan Perubahan' : 'Simpan Pesanan' }}
          </n-button>
        </div>
      </form>
    </n-modal>
  </div>
</template>

<script setup lang="ts">
import { computed, h, onMounted, reactive, ref } from 'vue'
import {
  NAlert,
  NButton,
  NDataTable,
  NInput,
  NInputNumber,
  NModal,
  NPopconfirm,
  NSelect,
  NSpace,
  NTag,
  type DataTableColumns,
} from 'naive-ui'
import {
  calcDeadlineInfo,
  calcSisaTagihan,
  calcStatusPembayaran,
  calcTotalTagihan,
  formatRupiah,
  formatTanggalID,
  KATEGORI_DESAIN_OPTIONS,
  METODE_BAYAR_OPTIONS,
  STATUS_PENGERJAAN_OPTIONS,
  todayWIB,
  type OrderItem,
  type StatusPembayaran,
  type StatusPengerjaan,
} from '@/utils/orders'
import { exportToCsv, exportToPdf } from '@/utils/export'

const orders = ref<OrderItem[]>([])
const loading = ref(false)
const saving = ref(false)
const errorMessage = ref('')
const formError = ref('')

// Filters & sort
const searchQuery = ref('')
const filterKategori = ref<string | null>(null)
const filterStatusPengerjaan = ref<string | null>(null)
const filterStatusBayar = ref<string | null>(null)
const filterBulan = ref<string | null>(null)
const sortBy = ref<'terbaru' | 'terlama' | 'deadline' | 'sisa_terbesar'>('terbaru')

// Modal state
const showModal = ref(false)
const editingId = ref<number | null>(null)

const form = reactive({
  tanggalMasuk: todayWIB(),
  namaKlien: '',
  kategoriDesain: 'Logo',
  detailPaket: '',
  deadline: todayWIB(),
  statusPengerjaan: 'Pending' as StatusPengerjaan,
  hargaDasar: 0,
  tambahanRushFee: 0,
  dpDibayar: 0,
  pelunasanDibayar: 0,
  metodeBayar: null as string | null,
  catatan: '',
})

const kategoriOptions = KATEGORI_DESAIN_OPTIONS.map((v) => ({ label: v, value: v }))
const statusPengerjaanOptions = STATUS_PENGERJAAN_OPTIONS.map((v) => ({ label: v, value: v }))
const metodeBayarOptions = METODE_BAYAR_OPTIONS.map((v) => ({ label: v, value: v }))

const kategoriFilterOptions = computed(() => {
  const set = new Set<string>(KATEGORI_DESAIN_OPTIONS)
  orders.value.forEach((o) => set.add(o.kategoriDesain))
  return Array.from(set).map((v) => ({ label: v, value: v }))
})

const statusPengerjaanFilterOptions = STATUS_PENGERJAAN_OPTIONS.map((v) => ({ label: v, value: v }))
const statusBayarFilterOptions = [
  { label: 'Belum Bayar', value: 'Belum Bayar' },
  { label: 'DP', value: 'DP' },
  { label: 'Lunas', value: 'Lunas' },
  { label: 'Batal', value: 'Batal' },
]

const bulanFilterOptions = computed(() => {
  const months = new Set<string>()
  orders.value.forEach((o) => {
    if (o.tanggalMasuk?.length >= 7) {
      months.add(o.tanggalMasuk.slice(0, 7))
    }
  })
  return Array.from(months)
    .sort((a, b) => b.localeCompare(a))
    .map((m) => ({ label: m, value: m }))
})

const sortOptions = [
  { label: 'Terbaru (Tgl Masuk)', value: 'terbaru' },
  { label: 'Terlama (Tgl Masuk)', value: 'terlama' },
  { label: 'Deadline Terdekat', value: 'deadline' },
  { label: 'Sisa Tagihan Terbesar', value: 'sisa_terbesar' },
]

const previewTotal = computed(() => calcTotalTagihan(form))
const previewSisa = computed(() => calcSisaTagihan(form))
const previewStatusBayar = computed(() => calcStatusPembayaran(form))

function statusBayarTagType(status: StatusPembayaran): 'default' | 'success' | 'warning' | 'error' {
  if (status === 'Lunas') return 'success'
  if (status === 'DP') return 'warning'
  if (status === 'Belum Bayar') return 'error'
  return 'default'
}

const filteredOrders = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  const list = orders.value.filter((o) => {
    if (q) {
      const hay = `${o.orderCode} ${o.namaKlien} ${o.detailPaket} ${o.kategoriDesain}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    if (filterKategori.value && o.kategoriDesain !== filterKategori.value) return false
    if (filterStatusPengerjaan.value && o.statusPengerjaan !== filterStatusPengerjaan.value) return false
    if (filterStatusBayar.value && calcStatusPembayaran(o) !== filterStatusBayar.value) return false
    if (filterBulan.value && !o.tanggalMasuk.startsWith(filterBulan.value)) return false
    return true
  })

  return [...list].sort((a, b) => {
    if (sortBy.value === 'terlama') return a.tanggalMasuk.localeCompare(b.tanggalMasuk)
    if (sortBy.value === 'deadline') return a.deadline.localeCompare(b.deadline)
    if (sortBy.value === 'sisa_terbesar') return calcSisaTagihan(b) - calcSisaTagihan(a)
    return b.tanggalMasuk.localeCompare(a.tanggalMasuk) || b.id - a.id
  })
})

const columns: DataTableColumns<OrderItem> = [
  {
    title: 'Kode',
    key: 'orderCode',
    width: 125,
    render: (row) => h('span', { class: 'font-mono text-xs font-semibold text-slate-700' }, row.orderCode),
  },
  {
    title: 'Tgl Masuk',
    key: 'tanggalMasuk',
    width: 110,
    render: (row) => formatTanggalID(row.tanggalMasuk),
  },
  {
    title: 'Klien & Paket',
    key: 'namaKlien',
    minWidth: 200,
    render: (row) =>
      h('div', { class: 'space-y-0.5' }, [
        h('div', { class: 'font-medium text-slate-800' }, row.namaKlien),
        h('div', { class: 'text-xs text-slate-500 truncate max-w-[240px]' }, `${row.kategoriDesain} • ${row.detailPaket}`),
      ]),
  },
  {
    title: 'Deadline',
    key: 'deadline',
    width: 150,
    render: (row) => {
      const info = calcDeadlineInfo(row)
      return h('div', { class: 'space-y-1' }, [
        h('div', { class: 'text-xs text-slate-700' }, formatTanggalID(row.deadline)),
        h(NTag, { size: 'tiny', type: info.tagType }, { default: () => info.label }),
      ])
    },
  },
  {
    title: 'Pengerjaan',
    key: 'statusPengerjaan',
    width: 130,
    render: (row) => h(NTag, { size: 'small', bordered: false }, { default: () => row.statusPengerjaan }),
  },
  {
    title: 'Harga Dasar',
    key: 'hargaDasar',
    width: 120,
    align: 'right',
    render: (row) => formatRupiah(row.hargaDasar),
  },
  {
    title: 'Rush Fee',
    key: 'tambahanRushFee',
    width: 110,
    align: 'right',
    render: (row) => formatRupiah(row.tambahanRushFee),
  },
  {
    title: 'Total Tagihan',
    key: 'totalTagihan',
    width: 130,
    align: 'right',
    render: (row) => formatRupiah(calcTotalTagihan(row)),
  },
  {
    title: 'DP Dibayar',
    key: 'dpDibayar',
    width: 115,
    align: 'right',
    render: (row) => formatRupiah(row.dpDibayar),
  },
  {
    title: 'Pelunasan',
    key: 'pelunasanDibayar',
    width: 115,
    align: 'right',
    render: (row) => formatRupiah(row.pelunasanDibayar),
  },
  {
    title: 'Sisa Tagihan',
    key: 'sisaTagihan',
    width: 130,
    align: 'right',
    render: (row) => {
      const sisa = calcSisaTagihan(row)
      return h('span', { class: sisa > 0 ? 'font-semibold text-rose-600' : 'text-slate-500' }, formatRupiah(sisa))
    },
  },
  {
    title: 'Status Bayar',
    key: 'statusPembayaran',
    width: 115,
    render: (row) => {
      const status = calcStatusPembayaran(row)
      return h(NTag, { size: 'small', type: statusBayarTagType(status) }, { default: () => status })
    },
  },
  {
    title: 'Metode Bayar',
    key: 'metodeBayar',
    width: 120,
    render: (row) => row.metodeBayar || '-',
  },
  {
    title: 'Terakhir Ditagih',
    key: 'terakhirDitagih',
    width: 120,
    render: (row) => formatTanggalID(row.terakhirDitagih),
  },
  {
    title: 'Aksi',
    key: 'actions',
    width: 140,
    fixed: 'right',
    render: (row) =>
      h(NSpace, { size: 'small' }, {
        default: () => [
          h(
            NButton,
            { size: 'tiny', secondary: true, onClick: () => openEditModal(row) },
            { default: () => 'Edit' }
          ),
          h(
            NPopconfirm,
            { onPositiveClick: () => handleDelete(row.id) },
            {
              trigger: () =>
                h(NButton, { size: 'tiny', type: 'error', secondary: true }, { default: () => 'Hapus' }),
              default: () => `Hapus pesanan ${row.orderCode}?`,
            }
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
      errorMessage.value = json.error?.message || 'Gagal memuat daftar pesanan.'
      return
    }
    orders.value = json.data ?? []
  } catch {
    errorMessage.value = 'Gagal terhubung ke server.'
  } finally {
    loading.value = false
  }
}

function resetForm() {
  form.tanggalMasuk = todayWIB()
  form.namaKlien = ''
  form.kategoriDesain = 'Logo'
  form.detailPaket = ''
  form.deadline = todayWIB()
  form.statusPengerjaan = 'Pending'
  form.hargaDasar = 0
  form.tambahanRushFee = 0
  form.dpDibayar = 0
  form.pelunasanDibayar = 0
  form.metodeBayar = null
  form.catatan = ''
  formError.value = ''
}

function openCreateModal() {
  editingId.value = null
  resetForm()
  showModal.value = true
}

function openEditModal(row: OrderItem) {
  editingId.value = row.id
  form.tanggalMasuk = row.tanggalMasuk
  form.namaKlien = row.namaKlien
  form.kategoriDesain = row.kategoriDesain
  form.detailPaket = row.detailPaket
  form.deadline = row.deadline
  form.statusPengerjaan = row.statusPengerjaan
  form.hargaDasar = row.hargaDasar
  form.tambahanRushFee = row.tambahanRushFee
  form.dpDibayar = row.dpDibayar
  form.pelunasanDibayar = row.pelunasanDibayar
  form.metodeBayar = row.metodeBayar
  form.catatan = row.catatan ?? ''
  formError.value = ''
  showModal.value = true
}

async function handleSubmit() {
  if (!form.namaKlien.trim() || !form.kategoriDesain.trim() || !form.detailPaket.trim()) {
    formError.value = 'Nama klien, kategori desain, dan detail paket wajib diisi.'
    return
  }

  saving.value = true
  formError.value = ''
  try {
    const url = editingId.value ? `/api/orders/${editingId.value}` : '/api/orders'
    const method = editingId.value ? 'PUT' : 'POST'
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        tanggalMasuk: form.tanggalMasuk,
        namaKlien: form.namaKlien.trim(),
        kategoriDesain: form.kategoriDesain.trim(),
        detailPaket: form.detailPaket.trim(),
        deadline: form.deadline,
        statusPengerjaan: form.statusPengerjaan,
        hargaDasar: form.hargaDasar ?? 0,
        tambahanRushFee: form.tambahanRushFee ?? 0,
        dpDibayar: form.dpDibayar ?? 0,
        pelunasanDibayar: form.pelunasanDibayar ?? 0,
        metodeBayar: form.metodeBayar || null,
        catatan: form.catatan.trim() || null,
      }),
    })

    const json = (await res.json()) as { error?: { message?: string } }
    if (!res.ok) {
      formError.value = json.error?.message || 'Gagal menyimpan pesanan.'
      return
    }

    showModal.value = false
    await fetchOrders()
  } catch {
    formError.value = 'Gagal terhubung ke server.'
  } finally {
    saving.value = false
  }
}

async function handleDelete(id: number) {
  try {
    const res = await fetch(`/api/orders/${id}`, {
      method: 'DELETE',
      credentials: 'include',
    })
    if (!res.ok) {
      const json = (await res.json().catch(() => ({}))) as { error?: { message?: string } }
      errorMessage.value = json.error?.message || 'Gagal menghapus pesanan.'
      return
    }
    await fetchOrders()
  } catch {
    errorMessage.value = 'Gagal terhubung ke server.'
  }
}

function handleExportCsv() {
  const headers = [
    'Kode', 'Tgl Masuk', 'Klien', 'Kategori', 'Detail Paket', 'Deadline',
    'Status Pengerjaan', 'Harga Dasar', 'Rush Fee', 'Total Tagihan',
    'DP Dibayar', 'Pelunasan', 'Sisa Tagihan', 'Status Bayar', 'Metode Bayar', 'Terakhir Ditagih',
  ]
  const rows = filteredOrders.value.map((o) => [
    o.orderCode, o.tanggalMasuk, o.namaKlien, o.kategoriDesain, o.detailPaket, o.deadline,
    o.statusPengerjaan, o.hargaDasar, o.tambahanRushFee, calcTotalTagihan(o),
    o.dpDibayar, o.pelunasanDibayar, calcSisaTagihan(o), calcStatusPembayaran(o),
    o.metodeBayar ?? '', o.terakhirDitagih ?? '',
  ])
  exportToCsv(`rekap-pesanan-${todayWIB()}.csv`, headers, rows)
}

function handleExportPdf() {
  const headers = [
    'Kode', 'Tgl Masuk', 'Klien', 'Kategori', 'Deadline', 'Pengerjaan',
    'Total Tagihan', 'Sisa Tagihan', 'Status Bayar',
  ]
  const rows = filteredOrders.value.map((o) => [
    o.orderCode, formatTanggalID(o.tanggalMasuk), o.namaKlien, o.kategoriDesain,
    formatTanggalID(o.deadline), o.statusPengerjaan,
    formatRupiah(calcTotalTagihan(o)), formatRupiah(calcSisaTagihan(o)), calcStatusPembayaran(o),
  ])
  exportToPdf('Rekap Pesanan Desain', `Dicetak pada ${formatTanggalID(todayWIB())}`, headers, rows)
}

onMounted(fetchOrders)
</script>
