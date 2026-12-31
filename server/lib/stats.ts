import { getDb } from '../db'
import { orders, type OrderRow } from '../db/schema'
import { todayWIB } from './time'

const MONTH_LABELS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
]

function orderTotal(o: OrderRow): number {
  return (o.hargaDasar || 0) + (o.tambahanRushFee || 0)
}

function orderPaid(o: OrderRow): number {
  return (o.dpDibayar || 0) + (o.pelunasanDibayar || 0)
}

function orderRemaining(o: OrderRow): number {
  if (o.statusPengerjaan === 'Batal') return 0
  return Math.max(0, orderTotal(o) - orderPaid(o))
}

function isActiveProject(o: OrderRow): boolean {
  return (
    o.statusPengerjaan === 'On-going' ||
    o.statusPengerjaan === 'Revisi' ||
    o.statusPengerjaan === 'Menunggu Pembayaran'
  )
}

export function extractAvailableYears(rows: OrderRow[], currentYear: string): string[] {
  const set = new Set<string>([currentYear])
  for (const r of rows) {
    if (r.tanggalMasuk?.length >= 4) {
      set.add(r.tanggalMasuk.slice(0, 4))
    }
  }
  return Array.from(set).sort((a, b) => b.localeCompare(a))
}

export async function getDashboardStats(d1: D1Database, yearParam?: string) {
  const db = getDb(d1)
  const allRows = await db.select().from(orders)
  const currentYear = todayWIB().slice(0, 4)
  const year = yearParam && /^\d{4}$/.test(yearParam) ? yearParam : currentYear
  const availableYears = extractAvailableYears(allRows, currentYear)

  const yearRows = allRows.filter((r) => r.tanggalMasuk.startsWith(`${year}-`) && r.statusPengerjaan !== 'Batal')

  let totalPesanan = 0
  let totalOmzet = 0
  let totalDanaDiterima = 0
  let projekAktif = 0
  let totalPiutang = 0

  for (const r of yearRows) {
    totalPesanan += 1
    totalOmzet += orderTotal(r)
    totalDanaDiterima += orderPaid(r)
    totalPiutang += orderRemaining(r)
    if (isActiveProject(r)) projekAktif += 1
  }

  const monthly = buildMonthlyRows(yearRows)
  const categories = buildCategoryRows(yearRows)

  const upcomingDeadlines = allRows
    .filter((r) => isActiveProject(r))
    .sort((a, b) => a.deadline.localeCompare(b.deadline))
    .slice(0, 5)

  const unpaidOrders = allRows
    .filter((r) => orderRemaining(r) > 0)
    .sort((a, b) => orderRemaining(b) - orderRemaining(a))
    .slice(0, 5)

  return {
    year,
    availableYears,
    summary: {
      totalPesanan,
      totalOmzet,
      totalDanaDiterima,
      projekAktif,
      totalPiutang,
    },
    monthly,
    categories,
    upcomingDeadlines,
    unpaidOrders,
  }
}

function buildMonthlyRows(yearRows: OrderRow[]) {
  const buckets = Array.from({ length: 12 }, (_, idx) => ({
    month: String(idx + 1).padStart(2, '0'),
    label: MONTH_LABELS[idx],
    jumlahOrder: 0,
    omzet: 0,
    kasDiterima: 0,
    piutang: 0,
  }))

  for (const r of yearRows) {
    const m = Number.parseInt(r.tanggalMasuk.slice(5, 7), 10)
    if (m >= 1 && m <= 12) {
      const b = buckets[m - 1]
      b.jumlahOrder += 1
      b.omzet += orderTotal(r)
      b.kasDiterima += orderPaid(r)
      b.piutang += orderRemaining(r)
    }
  }

  return buckets
}

function buildCategoryRows(yearRows: OrderRow[]) {
  const map = new Map<
    string,
    { kategori: string; jumlahOrder: number; omzet: number; kasDiterima: number; piutang: number }
  >()

  let grandTotalOmzet = 0
  for (const r of yearRows) {
    const total = orderTotal(r)
    grandTotalOmzet += total
    const existing = map.get(r.kategoriDesain) ?? {
      kategori: r.kategoriDesain,
      jumlahOrder: 0,
      omzet: 0,
      kasDiterima: 0,
      piutang: 0,
    }
    existing.jumlahOrder += 1
    existing.omzet += total
    existing.kasDiterima += orderPaid(r)
    existing.piutang += orderRemaining(r)
    map.set(r.kategoriDesain, existing)
  }

  return Array.from(map.values())
    .sort((a, b) => b.omzet - a.omzet)
    .map((item) => ({
      ...item,
      persentase: grandTotalOmzet > 0 ? Math.round((item.omzet / grandTotalOmzet) * 1000) / 10 : 0,
    }))
}

export async function getMonthlyStats(d1: D1Database, yearParam?: string) {
  const db = getDb(d1)
  const allRows = await db.select().from(orders)
  const currentYear = todayWIB().slice(0, 4)
  const year = yearParam && /^\d{4}$/.test(yearParam) ? yearParam : currentYear
  const availableYears = extractAvailableYears(allRows, currentYear)

  const yearRows = allRows.filter((r) => r.tanggalMasuk.startsWith(`${year}-`) && r.statusPengerjaan !== 'Batal')
  const months = buildMonthlyRows(yearRows)

  const totalTahun = months.reduce(
    (acc, m) => ({
      jumlahOrder: acc.jumlahOrder + m.jumlahOrder,
      omzet: acc.omzet + m.omzet,
      kasDiterima: acc.kasDiterima + m.kasDiterima,
      piutang: acc.piutang + m.piutang,
    }),
    { jumlahOrder: 0, omzet: 0, kasDiterima: 0, piutang: 0 }
  )

  return { year, availableYears, months, totalTahun }
}

export async function getCategoryStats(d1: D1Database, yearParam?: string) {
  const db = getDb(d1)
  const allRows = await db.select().from(orders)
  const currentYear = todayWIB().slice(0, 4)
  const year = yearParam && /^\d{4}$/.test(yearParam) ? yearParam : currentYear
  const availableYears = extractAvailableYears(allRows, currentYear)

  const yearRows = allRows.filter((r) => r.tanggalMasuk.startsWith(`${year}-`) && r.statusPengerjaan !== 'Batal')
  const categories = buildCategoryRows(yearRows)
  const totalOmzet = categories.reduce((sum, c) => sum + c.omzet, 0)

  return { year, availableYears, categories, totalOmzet }
}
