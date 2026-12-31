import { getCookie, setCookie, deleteCookie } from 'hono/cookie'
import type { Context, Next } from 'hono'

export const SESSION_COOKIE_NAME = 'rekap_session'
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7 // 7 days

export type AuthBindings = {
  DB: D1Database
  APP_PASSWORD?: string
  SESSION_SECRET?: string
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4)
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

async function signHmac(data: string, secret: string): Promise<string> {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(data))
  return toBase64Url(new Uint8Array(sig))
}

export async function createSessionToken(secret: string): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS
  const payload = toBase64Url(new TextEncoder().encode(JSON.stringify({ role: 'owner', exp })))
  const sig = await signHmac(payload, secret)
  return `${payload}.${sig}`
}

export async function verifySessionToken(token: string, secret: string): Promise<boolean> {
  const parts = token.split('.')
  if (parts.length !== 2) return false
  const [payload, sig] = parts
  if (!payload || !sig) return false

  const expectedSig = await signHmac(payload, secret)
  if (sig.length !== expectedSig.length) return false

  // Constant-time comparison
  let diff = 0
  for (let i = 0; i < sig.length; i++) {
    diff |= sig.charCodeAt(i) ^ expectedSig.charCodeAt(i)
  }
  if (diff !== 0) return false

  try {
    const decoded = JSON.parse(new TextDecoder().decode(fromBase64Url(payload))) as {
      exp?: number
    }
    if (!decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) {
      return false
    }
    return true
  } catch {
    return false
  }
}

export function setSessionCookie(c: Context, token: string): void {
  const isHttps = new URL(c.req.url).protocol === 'https:'
  setCookie(c, SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isHttps,
    sameSite: 'Lax',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  })
}

export function clearSessionCookie(c: Context): void {
  const isHttps = new URL(c.req.url).protocol === 'https:'
  deleteCookie(c, SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: isHttps,
    sameSite: 'Lax',
    path: '/',
  })
}

export async function isAuthenticated(c: Context<{ Bindings: AuthBindings }>): Promise<boolean> {
  const secret = c.env.SESSION_SECRET
  if (!secret) return false
  const token = getCookie(c, SESSION_COOKIE_NAME)
  if (!token) return false
  return verifySessionToken(token, secret)
}

export async function requireAuth(
  c: Context<{ Bindings: AuthBindings }>,
  next: Next
): Promise<Response | void> {
  const authed = await isAuthenticated(c)
  if (!authed) {
    return c.json({ error: { code: 'UNAUTHORIZED', message: 'Sesi tidak valid atau belum login.' } }, 401)
  }
  await next()
}
