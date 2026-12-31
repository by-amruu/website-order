<template>
  <div class="space-y-5">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div>
        <h2 class="text-xl font-semibold text-slate-800">Dashboard</h2>
        <p class="text-sm text-slate-500">Ringkasan pesanan, omzet, kas diterima, dan piutang.</p>
      </div>
      <div class="w-36">
        <n-select
          v-model:value="selectedYear"
          :options="yearOptions"
          @update:value="fetchDashboard"
        />
      </div>
    </div>

    <n-alert v-if="errorMessage" type="error" closable @close="errorMessage = ''">
      {{ errorMessage }}
    </n-alert>

    <!-- 4 Summary Cards -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="bg-white rounded-xl border border-slate-200 p-4">
        <div class="text-xs font-medium text-slate-500">Total Pesanan ({{ selectedYear }})</div>
        <div class="text-2xl font-bold text-slate-800 mt-1">{{ stats.summary.totalPesanan }}</div>
        <div class="text-xs text-slate-400 mt-1">Omzet: {{ formatRupiah(stats.summary.totalOmzet) }}</div>
      </div>
      <div class="bg-white rounded-xl border border-slate-200 p-4">
        <div class="text-xs font-medium text-slate-500">Total Dana Diterima</div>
        <div class="text-2xl font-bold text-emerald-600 mt-1">
          {{ formatRupiah(stats.summary.totalDanaDiterima) }}
        </div>
        <div class="text-xs text-slate-400 mt-1">Kas masuk (DP + Pelunasan)</div>
      </div>
      <div class="bg-white rounded-xl border border-slate-200 p-4">
        <div class="text-xs font-medium text-slate-500">Projek Aktif</div>
        <div class="text-2xl font-bold text-amber-600 mt-1">{{ stats.summary.projekAktif }}</div>
        <div class="text-xs text-slate-400 mt-1">Belum Selesai / Batal</div>
      </div>
      <div class="bg-white rounded-xl border border-slate-200 p-4">
        <div class="text-xs font-medium text-slate-500">Total Piutang</div>
        <div class="text-2xl font-bold text-rose-600 mt-1">
          {{ formatRupiah(stats.summary.totalPiutang) }}
        </div>
        <div class="text-xs text-slate-400 mt-1">Tagihan belum dibayar</div>
      </div>
    </div>

    <!-- Monthly Chart & Category Contribution -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <!-- Monthly Omzet vs Kas Chart -->
      <div class="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-4 space-y-4">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-semibold text-slate-800">Omzet &amp; Kas Bulanan ({{ selectedYear }})</h3>
          <div class="flex items-center gap-3 text-xs text-slate-500">
            <span class="flex items-center gap-1">
              <span class="w-2.5 h-2.5 rounded-sm bg-slate-300 inline-block"></span> Omzet
            </span>
            <span class="flex items-center gap-1">
              <span class="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block"></span> Kas Diterima
            </span>
          </div>
        </div>

        <div class="grid grid-cols-12 gap-1.5 items-end h-44 pt-4">
          <div
            v-for="m in stats.monthly"
            :key="m.month"
            class="flex flex-col items-center gap-1 h-full justify-end"
            :title="`${m.label}: Omzet ${formatRupiah(m.omzet)} | Kas ${formatRupiah(m.kasDiterima)}`"
          >
            <div class="w-full flex items-end justify-center gap-0.5 h-32">
              <div
                class="w-2.5 bg-slate-300 rounded-t transition-all"
                :style="{ height: barHeight(m.omzet) }"
              ></div>
              <div
                class="w-2.5 bg-emerald-500 rounded-t transition-all"
                :style="{ height: barHeight(m.kasDiterima) }"
              ></div>
            </div>
            <span class="text-[10px] text-slate-500">{{ m.label }}</span>
          </div>
        </div>
      </div>

      <!-- Category Summary -->
      <div class="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
        <h3 class="text-sm font-semibold text-slate-800">Kontribusi Kategori</h3>
        <div v-if="stats.categories.length === 0" class="text-sm text-slate-400 py-6 text-center">
          Belum ada data kategori.
        </div>
        <div v-else class="space-y-3">
          <div v-for="cat in stats.categories" :key="cat.kategori" class="space-y-1">
            <div class="flex justify-between text-xs">
              <span class="font-medium text-slate-700">{{ cat.kategori }} ({{ cat.jumlahOrder }})</span>
              <span class="text-slate-500">{{ cat.persentase }}%</span>
            </div>
            <div class="w-full bg-slate-100 rounded-full h-2">
              <div
                class="bg-emerald-500 h-2 rounded-full"
                :style="{ width: `${Math.min(100, cat.persentase)}%` }"
              ></div>
            </div>
            <div class="text-[11px] text-slate-400">{{ formatRupiah(cat.omzet) }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Deadline & Unpaid Panels -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div class="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-semibold text-slate-800">Deadline Terdekat</h3>
          <router-link to="/deadlines" class="text-xs text-emerald-600 hover:underline">Lihat semua</router-link>
        </div>
        <div v-if="stats.upcomingDeadlines.length === 0" class="text-sm text-slate-400 py-4 text-center">
          Tidak ada deadline aktif.
        </div>
        <div v-else class="divide-y divide-slate-100">
          <div
            v-for="item in stats.upcomingDeadlines"
            :key="item.id"
            class="py-2 flex items-center justify-between gap-2 text-sm"
          >
            <div>
              <div class="font-medium text-slate-800">{{ item.namaKlien }}</div>
              <div class="text-xs text-slate-500">{{ item.orderCode }} • {{ item.kategoriDesain }}</div>
            </div>
            <div class="text-right">
              <div class="text-xs text-slate-600">{{ formatTanggalID(item.deadline) }}</div>
              <n-tag size="tiny" :type="calcDeadlineInfo(item).tagType">
                {{ calcDeadlineInfo(item).label }}
              </n-tag>
            </div>
          </div>
        </div>
      </div>

      <div class="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-semibold text-slate-800">Tagihan Belum Lunas</h3>
          <router-link to="/receivables" class="text-xs text-emerald-600 hover:underline">Lihat semua</router-link>
        </div>
        <div v-if="stats.unpaidOrders.length === 0" class="text-sm text-slate-400 py-4 text-center">
          Semua pesanan sudah lunas.
        </div>
        <div v-else class="divide-y divide-slate-100">
          <div
            v-for="item in stats.unpaidOrders"
            :key="item.id"
            class="py-2 flex items-center justify-between gap-2 text-sm"
          >
            <div>
              <div class="font-medium text-slate-800">{{ item.namaKlien }}</div>
              <div class="text-xs text-slate-500">{{ item.orderCode }} • {{ item.statusPengerjaan }}</div>
            </div>
            <div class="text-right font-semibold text-rose-600 text-sm">
              {{ formatRupiah(calcSisaTagihan(item)) }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { NAlert, NSelect, NTag } from 'naive-ui'
import {
  calcDeadlineInfo,
  calcSisaTagihan,
  formatRupiah,
  formatTanggalID,
  todayWIB,
  type OrderItem,
} from '@/utils/orders'

const selectedYear = ref(todayWIB().slice(0, 4))
const availableYears = ref<string[]>([selectedYear.value])
const errorMessage = ref('')

const stats = reactive({
  summary: {
    totalPesanan: 0,
    totalOmzet: 0,
    totalDanaDiterima: 0,
    projekAktif: 0,
    totalPiutang: 0,
  },
  monthly: [] as Array<{ month: string; label: string; jumlahOrder: number; omzet: number; kasDiterima: number }>,
  categories: [] as Array<{ kategori: string; jumlahOrder: number; omzet: number; kasDiterima: number; persentase: number }>,
  upcomingDeadlines: [] as OrderItem[],
  unpaidOrders: [] as OrderItem[],
})

const yearOptions = computed(() => availableYears.value.map((y) => ({ label: y, value: y })))

const maxMonthlyValue = computed(() => {
  let max = 0
  for (const m of stats.monthly) {
    if (m.omzet > max) max = m.omzet
    if (m.kasDiterima > max) max = m.kasDiterima
  }
  return max
})

function barHeight(val: number): string {
  if (maxMonthlyValue.value <= 0 || val <= 0) return '2px'
  const pct = Math.max(4, Math.round((val / maxMonthlyValue.value) * 100))
  return `${pct}%`
}

async function fetchDashboard() {
  errorMessage.value = ''
  try {
    const res = await fetch(`/api/stats/dashboard?year=${selectedYear.value}`, { credentials: 'include' })
    const json = (await res.json()) as {
      data?: {
        availableYears?: string[]
        summary?: typeof stats.summary
        monthly?: typeof stats.monthly
        categories?: typeof stats.categories
        upcomingDeadlines?: OrderItem[]
        unpaidOrders?: OrderItem[]
      }
      error?: { message?: string }
    }
    if (!res.ok || !json.data) {
      errorMessage.value = json.error?.message || 'Gagal memuat data dashboard.'
      return
    }
    const d = json.data
    availableYears.value = d.availableYears ?? [selectedYear.value]
    if (d.summary) stats.summary = d.summary
    stats.monthly = d.monthly ?? []
    stats.categories = d.categories ?? []
    stats.upcomingDeadlines = d.upcomingDeadlines ?? []
    stats.unpaidOrders = d.unpaidOrders ?? []
  } catch {
    errorMessage.value = 'Gagal terhubung ke server.'
  }
}

onMounted(fetchDashboard)
</script>
