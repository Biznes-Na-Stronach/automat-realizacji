// Połączenie z bazą po stronie serwera (Vercel). Klucz serwisowy NIGDY nie trafia do przeglądarki.
import { createClient } from '@supabase/supabase-js'

// Nazwy zmiennych: ręcznie wpisane w Vercelu albo dodane przez integrację Supabase ↔ Vercel.
// Adres bazy bez ukośnika i /rest/v1 na końcu — inaczej logowanie zwraca „Invalid path specified in request URL”.
export const SUPABASE_URL = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim().replace(/\/+$/, '').replace(/\/(rest|auth)\/v1$/, '') || undefined
export const KLUCZ_PUBLICZNY = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  || process.env.SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
const KLUCZ_SERWISOWY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY

export function baza() {
  if (!SUPABASE_URL || !KLUCZ_SERWISOWY) throw new Error('Brak SUPABASE_URL albo SUPABASE_SERVICE_ROLE_KEY w ustawieniach Vercela')
  return createClient(SUPABASE_URL, KLUCZ_SERWISOWY, { auth: { persistSession: false, autoRefreshToken: false } })
}

export async function ustawienia(db) {
  const { data, error } = await db.from('ustawienia').select('klucz, wartosc')
  if (error) throw new Error('Nie mogę odczytać ustawień: ' + error.message + ' (czy wgrałeś supabase/schemat.sql?)')
  return Object.fromEntries((data || []).map((r) => [r.klucz, r.wartosc]))
}

export function json(res, kod, dane) {
  res.statusCode = kod
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(dane))
}

export async function surowe(req) {
  if (typeof req.body === 'string') return req.body
  if (req.body && Buffer.isBuffer(req.body)) return req.body.toString('utf8')
  let s = ''
  for await (const c of req) s += c
  return s
}

/** Sprawdza, czy żądanie z panelu pochodzi od właściciela (token sesji Supabase w nagłówku). */
export async function wlasciciel(req, db) {
  const jwt = (req.headers.authorization || '').replace(/^Bearer\s+/i, '')
  if (!jwt) return null
  const { data, error } = await db.auth.getUser(jwt)
  if (error || !data?.user?.email) return null
  const { data: w } = await db.from('wlasciciel').select('email').eq('email', data.user.email.toLowerCase()).maybeSingle()
  return w ? data.user : null
}

export function adresPanelu(req) {
  const host = req.headers['x-forwarded-host'] || req.headers.host
  const proto = req.headers['x-forwarded-proto'] || 'https'
  return `${proto}://${host}`
}
