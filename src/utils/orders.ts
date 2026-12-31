export const STATUS_PENGERJAAN_OPTIONS = [
  'Pending',
  'On-going',
  'Revisi',
  'Menunggu Pembayaran',
  'Selesai',
  'Batal',
] as const

export type StatusPengerjaan = (typeof STATUS_PENGERJAAN_OPTIONS)[number]

export type StatusPembayaran = 'Belum Bayar' | 'DP' | 'Lunas' | 'Batal'

export const KATEGORI_DESAIN_OPTIONS = [
  'Logo',
  'Poster / Flyer',
  'Social Media',
  'UI/UX',
  'Branding',
  'Ilustrasi',
  'Lainnya',
] as const

export const METODE_BAYAR_OPTIONS = [
  'Transfer Bank',
  'QRIS',
  'E-Wallet',
  'Cash',
] as const

export interface OrderItem {
  id: number
  orderCode: string
  tanggalMasuk: string
  namaKlien: string
  kategoriDesain: string
  detailPaket: string
  deadline: string
  statusPengerjaan: StatusPengerjaan
  hargaDasar: number
  tambahanRushFee: number
  dpDibayar: number
  pelunasanDibayar: number
  metodeBayar: string | null
  terakhirDitagih: string | null
  catatan: string | null
  createdAt: string
  updatedAt: string
}

export function todayWIB(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatTanggalID(dateStr: string | null | undefined): string {
  if (!dateStr) return '-'
  const [y, m, d] = dateStr.split('-').map(Number)
  if (!y || !m || !d) return dateStr
  const date = new Date(Date.UTC(y, m - 1, d))
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date)
}

export function calcTotalTagihan(order: Pick<OrderItem, 'hargaDasar' | 'tambahanRushFee'>): number {
  return (order.hargaDasar || 0) + (order.tambahanRushFee || 0)
}

export function calcTotalDibayar(order: Pick<OrderItem, 'dpDibayar' | 'pelunasanDibayar'>): number {
  return (order.dpDibayar || 0) + (order.pelunasanDibayar || 0)
}

export function calcSisaTagihan(
  order: Pick<OrderItem, 'hargaDasar' | 'tambahanRushFee' | 'dpDibayar' | 'pelunasanDibayar'>
): number {
  return Math.max(0, calcTotalTagihan(order) - calcTotalDibayar(order))
}

export function calcStatusPembayaran(
  order: Pick<
    OrderItem,
    'statusPengerjaan' | 'hargaDasar' | 'tambahanRushFee' | 'dpDibayar' | 'pelunasanDibayar'
  >
): StatusPembayaran {
  if (order.statusPengerjaan === 'Batal') return 'Batal'
  const total = calcTotalTagihan(order)
  const dibayar = calcTotalDibayar(order)
  const sisa = Math.max(0, total - dibayar)
  if (total > 0 && sisa === 0) return 'Lunas'
  if (dibayar > 0) return 'DP'
  return 'Belum Bayar'
}

export function calcSisaHari(deadline: string, referenceDate = todayWIB()): number {
  const [dy, dm, dd] = deadline.split('-').map(Number)
  const [ry, rm, rd] = referenceDate.split('-').map(Number)
  if (!dy || !dm || !dd || !ry || !rm || !rd) return 0
  const deadlineUtc = Date.UTC(dy, dm - 1, dd)
  const refUtc = Date.UTC(ry, rm - 1, rd)
  return Math.round((deadlineUtc - refUtc) / (1000 * 60 * 60 * 24))
}

export function calcDeadlineInfo(
  order: Pick<OrderItem, 'deadline' | 'statusPengerjaan'>,
  referenceDate = todayWIB()
): { label: string; tagType: 'default' | 'success' | 'warning' | 'error'; sisaHari: number } {
  const sisaHari = calcSisaHari(order.deadline, referenceDate)
  if (order.statusPengerjaan === 'Selesai') {
    return { label: 'Selesai', tagType: 'default', sisaHari }
  }
  if (order.statusPengerjaan === 'Batal') {
    return { label: 'Batal', tagType: 'default', sisaHari }
  }
  if (sisaHari < 0) {
    return { label: `Overdue (${Math.abs(sisaHari)}h)`, tagType: 'error', sisaHari }
  }
  if (sisaHari === 0) {
    return { label: 'Hari Ini', tagType: 'warning', sisaHari }
  }
  if (sisaHari <= 3) {
    return { label: `Due Soon (${sisaHari}h)`, tagType: 'warning', sisaHari }
  }
  return { label: `${sisaHari} hari lagi`, tagType: 'success', sisaHari }
}
