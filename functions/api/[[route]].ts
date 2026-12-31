import { Hono } from 'hono'

export type Env = {
  Bindings: {
    DB: D1Database
  }
}

const app = new Hono<Env>().basePath('/api')

app.get('/health', async (c) => {
  return c.json({
    data: {
      status: 'ok',
      timestamp: new Date().toISOString(),
    },
  })
})

export const onRequest: PagesFunction<Env['Bindings']> = (context) => {
  return app.fetch(context.request, context.env, context as unknown as ExecutionContext)
}
