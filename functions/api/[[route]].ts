import { Hono } from 'hono'
import {
  clearSessionCookie,
  createSessionToken,
  isAuthenticated,
  requireAuth,
  setSessionCookie,
  type AuthBindings,
} from '../../server/lib/auth'
import {
  createOrder,
  deleteOrder,
  getOrderById,
  listOrders,
  markOrderBilled,
  updateOrder,
  validateOrderInput,
  type OrderInput,
} from '../../server/lib/orders'
import {
  getCategoryStats,
  getDashboardStats,
  getMonthlyStats,
} from '../../server/lib/stats'

export type Env = {
  Bindings: AuthBindings
}

const app = new Hono<Env>().basePath('/api')

// Public health check
app.get('/health', async (c) => {
  return c.json({
    data: {
      status: 'ok',
      timestamp: new Date().toISOString(),
    },
  })
})

// Auth endpoints
app.post('/auth/login', async (c) => {
  const expectedPassword = c.env.APP_PASSWORD
  const secret = c.env.SESSION_SECRET
  if (!expectedPassword || !secret) {
    return c.json(
      { error: { code: 'SERVER_CONFIG_ERROR', message: 'APP_PASSWORD atau SESSION_SECRET belum dikonfigurasi.' } },
      500
    )
  }

  const body = (await c.req.json().catch(() => ({}))) as { password?: unknown }
  if (typeof body.password !== 'string' || body.password !== expectedPassword) {
    return c.json({ error: { code: 'INVALID_CREDENTIALS', message: 'Password salah.' } }, 401)
  }

  const token = await createSessionToken(secret)
  setSessionCookie(c, token)
  return c.json({ data: { authenticated: true } })
})

app.post('/auth/logout', async (c) => {
  clearSessionCookie(c)
  return c.json({ data: { authenticated: false } })
})

app.get('/auth/me', async (c) => {
  const authenticated = await isAuthenticated(c)
  return c.json({ data: { authenticated } })
})

// Protected orders routes
app.use('/orders/*', requireAuth)
app.use('/orders', requireAuth)

app.get('/orders', async (c) => {
  const rows = await listOrders(c.env.DB)
  return c.json({ data: rows })
})

app.post('/orders', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as Record<string, unknown>
  const { data, error } = validateOrderInput(body, false)
  if (error || !data) {
    return c.json({ error: { code: 'VALIDATION_ERROR', message: error ?? 'Input tidak valid.' } }, 400)
  }

  const created = await createOrder(c.env.DB, data as OrderInput)
  return c.json({ data: created }, 201)
})

app.get('/orders/:id', async (c) => {
  const id = Number.parseInt(c.req.param('id'), 10)
  if (Number.isNaN(id) || id <= 0) {
    return c.json({ error: { code: 'INVALID_ID', message: 'ID order tidak valid.' } }, 400)
  }

  const row = await getOrderById(c.env.DB, id)
  if (!row) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'Order tidak ditemukan.' } }, 404)
  }
  return c.json({ data: row })
})

app.put('/orders/:id', async (c) => {
  const id = Number.parseInt(c.req.param('id'), 10)
  if (Number.isNaN(id) || id <= 0) {
    return c.json({ error: { code: 'INVALID_ID', message: 'ID order tidak valid.' } }, 400)
  }

  const body = (await c.req.json().catch(() => ({}))) as Record<string, unknown>
  const { data, error } = validateOrderInput(body, true)
  if (error || !data) {
    return c.json({ error: { code: 'VALIDATION_ERROR', message: error ?? 'Input tidak valid.' } }, 400)
  }

  const updated = await updateOrder(c.env.DB, id, data)
  if (!updated) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'Order tidak ditemukan.' } }, 404)
  }
  return c.json({ data: updated })
})

app.delete('/orders/:id', async (c) => {
  const id = Number.parseInt(c.req.param('id'), 10)
  if (Number.isNaN(id) || id <= 0) {
    return c.json({ error: { code: 'INVALID_ID', message: 'ID order tidak valid.' } }, 400)
  }

  const deleted = await deleteOrder(c.env.DB, id)
  if (!deleted) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'Order tidak ditemukan.' } }, 404)
  }
  return c.json({ data: { deletedId: id } })
})

app.post('/orders/:id/mark-billed', async (c) => {
  const id = Number.parseInt(c.req.param('id'), 10)
  if (Number.isNaN(id) || id <= 0) {
    return c.json({ error: { code: 'INVALID_ID', message: 'ID order tidak valid.' } }, 400)
  }

  const updated = await markOrderBilled(c.env.DB, id)
  if (!updated) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'Order tidak ditemukan.' } }, 404)
  }
  return c.json({ data: updated })
})

// Protected stats routes
app.use('/stats/*', requireAuth)

app.get('/stats/dashboard', async (c) => {
  const year = c.req.query('year')
  const data = await getDashboardStats(c.env.DB, year)
  return c.json({ data })
})

app.get('/stats/monthly', async (c) => {
  const year = c.req.query('year')
  const data = await getMonthlyStats(c.env.DB, year)
  return c.json({ data })
})

app.get('/stats/categories', async (c) => {
  const year = c.req.query('year')
  const data = await getCategoryStats(c.env.DB, year)
  return c.json({ data })
})

export const onRequest: PagesFunction<Env['Bindings']> = (context) => {
  return app.fetch(context.request, context.env, context as unknown as ExecutionContext)
}
