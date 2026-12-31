import { sqliteTable, integer, text } from 'drizzle-orm/sqlite-core'

export const STATUS_PENGERJAAN_VALUES = [
  'Pending',
  'On-going',
  'Revisi',
  'Menunggu Pembayaran',
  'Selesai',
  'Batal',
] as const

export type StatusPengerjaan = (typeof STATUS_PENGERJAAN_VALUES)[number]

export const orders = sqliteTable('orders', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  orderCode: text('order_code').notNull().unique(),
  tanggalMasuk: text('tanggal_masuk').notNull(),
  namaKlien: text('nama_klien').notNull(),
  kategoriDesain: text('kategori_desain').notNull(),
  detailPaket: text('detail_paket').notNull(),
  deadline: text('deadline').notNull(),
  statusPengerjaan: text('status_pengerjaan').$type<StatusPengerjaan>().notNull().default('Pending'),
  hargaDasar: integer('harga_dasar').notNull().default(0),
  tambahanRushFee: integer('tambahan_rush_fee').notNull().default(0),
  dpDibayar: integer('dp_dibayar').notNull().default(0),
  pelunasanDibayar: integer('pelunasan_dibayar').notNull().default(0),
  metodeBayar: text('metode_bayar'),
  terakhirDitagih: text('terakhir_ditagih'),
  catatan: text('catatan'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
})

export type OrderRow = typeof orders.$inferSelect
export type NewOrderRow = typeof orders.$inferInsert
