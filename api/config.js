// Publiczna konfiguracja dla przeglądarki: adres bazy i klucz publiczny (jawne z natury).
import { SUPABASE_URL, KLUCZ_PUBLICZNY, json } from './_lib/baza.js'

export default function handler(req, res) {
  if (!SUPABASE_URL || !KLUCZ_PUBLICZNY) return json(res, 500, { blad: 'Brak SUPABASE_URL albo SUPABASE_ANON_KEY w ustawieniach Vercela' })
  res.setHeader('Cache-Control', 'no-store')
  return json(res, 200, { supabaseUrl: SUPABASE_URL, kluczPubliczny: KLUCZ_PUBLICZNY })
}
