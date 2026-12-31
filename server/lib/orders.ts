import { desc, eq, like } from 'drizzle-orm'
import { getDb } from '../db'
import { orders, STATUS_PENGERJAAN_VALUES, type StatusPengerjaan } from '../db/schema'
import { nowIso, todayWIB } from './time'

export type OrderInput = {
  tanggalMasuk: string
  namaKlien: string
  kategoriDesain: string
  detailPaket: string
  deadline: string
  statusPengerjaan?: StatusPengerjaan
  hargaDasar: number
  tambahanRushFee?: number
  dpDibayar?: number
  pelunasanDibayar?: number
  metodeBayar?: string | null
  terakhirDitagih?: string | null
  catatan?: string | null
}

function isNonNegativeInt(val: unknown): val is number {
  return typeof val === 'number' && Number.isInteger(val) && val >= 0
}

function isValidDateString(val: unknown): val is string {
  return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val.trim())
}

export function validateOrderInput(
  body: Record<string, unknown>,
  isPartial = false
): { data?: Partial<OrderInput>; error?: string } {
  const data: Partial<OrderInput> = {}

  if (!isPartial || body.tanggalMasuk !== undefined) {
    if (!isValidDateString(body.tanggalMasuk)) {
      return { error: 'tanggalMasuk wajib berformat YYYY-MM-DD.' }
    }
    data.tanggalMasuk = body.tanggalMasuk.trim()
  }

  if (!isPartial || body.namaKlien !== undefined) {
    if (typeof body.namaKlien !== 'string' || !body.namaKlien.trim()) {
      return { error: 'namaKlien wajib diisi.' }
    }
    data.namaKlien = body.namaKlien.trim()
  }

  if (!isPartial || body.kategoriDesain !== undefined) {
    if (typeof body.kategoriDesain !== 'string' || !body.kategoriDesain.trim()) {
      return { error: 'kategoriDesain wajib diisi.' }
    }
    data.kategoriDesain = body.kategoriDesain.trim()
  }

  if (!isPartial || body.detailPaket !== undefined) {
    if (typeof body.detailPaket !== 'string' || !body.detailPaket.trim()) {
      return { error: 'detailPaket wajib diisi.' }
    }
    data.detailPaket = body.detailPaket.trim()
  }

  if (!isPartial || body.deadline !== undefined) {
    if (!isValidDateString(body.deadline)) {
      return { error: 'deadline wajib berformat YYYY-MM-DD.' }
    }
    data.deadline = body.deadline.trim()
  }

  if (body.statusPengerjaan !== undefined) {
    if (
      typeof body.statusPengerjaan !== 'string' ||
      !(STATUS_PENGERJAAN_VALUES as readonly string[]).includes(body.statusPengerjaan)
    ) {
      return { error: 'statusPengerjaan tidak valid.' }
    }
    data.statusPengerjaan = body.statusPengerjaan as StatusPengerjaan
  }

  if (!isPartial || body.hargaDasar !== undefined) {
    if (!isNonNegativeInt(body.hargaDasar)) {
      return { error: 'hargaDasar wajib bilangan bulat >= 0.' }
    }
    data.hargaDasar = body.hargaDasar
  }

  const intFields = ['tambahanRushFee', 'dpDibayar', 'pelunasanDibayar'] as const
  for (const field of intFields) {
    if (body[field] !== undefined) {
      if (!isNonNegativeInt(body[field])) {
        return { error: `${field} wajib bilangan bulat >= 0.` }
      }
      data[field] = body[field]
    }
  }

  if (body.metodeBayar !== undefined) {
    data.metodeBayar = typeof body.metodeBayar === 'string' && body.metodeBayar.trim() ? body.metodeBayar.trim() : null
  }

  if (body.terakhirDitagih !== undefined) {
    if (body.terakhirDitagih === null || body.terakhirDitagih === '') {
      data.terakhirDitagih = null
    } else if (isValidDateString(body.terakhirDitagih)) {
      data.terakhirDitagih = body.terakhirDitagih.trim()
    } else {
      return { error: 'terakhirDitagih wajib berformat YYYY-MM-DD atau null.' }
    }
  }

  if (body.catatan !== undefined) {
    data.catatan = typeof body.catatan === 'string' && body.catatan.trim() ? body.catatan.trim() : null
  }

  if (!isPartial) {
    const totalTagihan = (data.hargaDasar ?? 0) + (data.tambahanRushFee ?? 0)
    const totalDibayar = (data.dpDibayar ?? 0) + (data.pelunasanDibayar ?? 0)
    if (totalDibayar > totalTagihan) {
      return {
        error: 'Total pembayaran (DP + Pelunasan) tidak boleh melebihi total tagihan (Harga Dasar + Rush Fee).',
      }
    }
  }

  return { data }
}

/**
 * Generates a unique order code in the format DSN-YYYY-0001 per year.
 */
export async function generateOrderCode(d1: D1Database, year: string): Promise<string> {
  const db = getDb(d1)
  const prefix = `DSN-${year}-`
  const rows = await db
    .select({ orderCode: orders.orderCode })
    .from(orders)
    .where(like(orders.orderCode, `${prefix}%`))
    .orderBy(desc(orders.orderCode))
    .limit(1)

  let nextSeq = 1
  if (rows.length > 0) {
    const lastCode = rows[0].orderCode
    const seqPart = lastCode.slice(prefix.length)
    const parsed = Number.parseInt(seqPart, 10)
    if (!Number.isNaN(parsed) && parsed >= 1) {
      nextSeq = parsed + 1
    }
  }

  return `${prefix}${String(nextSeq).padStart(4, '0')}`
}

export async function listOrders(d1: D1Database) {
  const db = getDb(d1)
  return db.select().from(orders).orderBy(desc(orders.tanggalMasuk), desc(orders.id))
}

export async function getOrderById(d1: D1Database, id: number) {
  const db = getDb(d1)
  const rows = await db.select().from(orders).where(eq(orders.id, id)).limit(1)
  return rows[0] ?? null
}

export async function createOrder(d1: D1Database, input: OrderInput) {
  const db = getDb(d1)
  const year = input.tanggalMasuk.slice(0, 4)
  const orderCode = await generateOrderCode(d1, year)
  const now = nowIso()

  const inserted = await db
    .insert(orders)
    .values({
      orderCode,
      tanggalMasuk: input.tanggalMasuk,
      namaKlien: input.namaKlien,
      kategoriDesain: input.kategoriDesain,
      detailPaket: input.detailPaket,
      deadline: input.deadline,
      statusPengerjaan: input.statusPengerjaan ?? 'Pending',
      hargaDasar: input.hargaDasar,
      tambahanRushFee: input.tambahanRushFee ?? 0,
      dpDibayar: input.dpDibayar ?? 0,
      pelunasanDibayar: input.pelunasanDibayar ?? 0,
      metodeBayar: input.metodeBayar ?? null,
      terakhirDitagih: input.terakhirDitagih ?? null,
      catatan: input.catatan ?? null,
      createdAt: now,
      updatedAt: now,
    })
    .returning()

  return inserted[0]
}

export async function updateOrder(d1: D1Database, id: number, input: Partial<OrderInput>) {
  const db = getDb(d1)
  const updated = await db
    .update(orders)
    .set({
      ...input,
      updatedAt: nowIso(),
    })
    .where(eq(orders.id, id))
    .returning()

  return updated[0] ?? null
}

export async function deleteOrder(d1: D1Database, id: number) {
  const db = getDb(d1)
  const deleted = await db.delete(orders).where(eq(orders.id, id)).returning()
  return deleted[0] ?? null
}

export async function markOrderBilled(d1: D1Database, id: number) {
  const db = getDb(d1)
  const updated = await db
    .update(orders)
    .set({
      terakhirDitagih: todayWIB(),
      updatedAt: nowIso(),
    })
    .where(eq(orders.id, id))
    .returning()

  return updated[0] ?? null
}
