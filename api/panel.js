// Akcje z panelu (tylko właściciel): ręczne uruchomienie agenta, test Slacka.
import { baza, ustawienia, json, wlasciciel, SUPABASE_URL } from './_lib/baza.js'
import { uruchomAgenta, refSupabase } from './_lib/claude.js'
import { napiszNaSlacka } from './_lib/slack.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { blad: 'Tylko POST' })
  const db = baza()
  if (!(await wlasciciel(req, db))) return json(res, 401, { blad: 'Zaloguj się jako właściciel panelu' })
  const ust = await ustawienia(db)
  const { akcja, projekt, polecenie } = req.body || {}
  try {
    if (akcja === 'test_slack') {
      await napiszNaSlacka(ust, 'Test z panelu: połączenie ze Slackiem działa. :white_check_mark:')
      return json(res, 200, { ok: true })
    }
    if (akcja === 'uruchom') {
      const wynik = await uruchomAgenta(ust, {
        projekt: projekt ? Number(projekt) : null,
        zdarzenie: projekt ? 'reczne' : 'test',
        polecenie: polecenie || undefined,
        supabase_projekt: refSupabase(SUPABASE_URL),
      })
      return json(res, 200, { ok: true, sesja: wynik.claude_code_session_url || null })
    }
    return json(res, 400, { blad: 'Nieznana akcja' })
  } catch (e) {
    return json(res, 200, { ok: false, blad: e.message })
  }
}
