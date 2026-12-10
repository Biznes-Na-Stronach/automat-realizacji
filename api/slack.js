// Zdarzenia ze Slacka: odpowiedź wykonawcy w wątku projektu → zapis w bazie → agent rusza dalej.
import { waitUntil } from '@vercel/functions'
import { baza, ustawienia, json, surowe, SUPABASE_URL } from './_lib/baza.js'
import { podpisSlackaOk, napiszNaSlacka } from './_lib/slack.js'
import { uruchomAgenta, refSupabase } from './_lib/claude.js'

export const config = { api: { bodyParser: false } }

async function obsluz(db, ust, ev) {
  // Projekt: po wątku, a w zwykłej wiadomości po numerze „#001”
  let projekt = null
  if (ev.thread_ts) projekt = (await db.from('projekty').select('id, numer').eq('slack_watek', ev.thread_ts).maybeSingle()).data
  if (!projekt) {
    const m = String(ev.text || '').match(/#\s?0*(\d+)/)
    if (m) projekt = (await db.from('projekty').select('id, numer').eq('id', Number(m[1])).maybeSingle()).data
  }
  if (!projekt) {
    await napiszNaSlacka(ust, 'Nie wiem, którego projektu dotyczy ta wiadomość. Odpowiedz w wątku projektu albo dopisz jego numer, np. #001.', ev.thread_ts || ev.ts)
    return
  }
  await db.from('wiadomosci').insert({ projekt_id: projekt.id, kierunek: 'od_wykonawcy', tresc: ev.text || '', slack_ts: ev.ts })
  try {
    await uruchomAgenta(ust, { projekt: projekt.id, zdarzenie: 'odpowiedz', odpowiedz: ev.text || '', supabase_projekt: refSupabase(SUPABASE_URL) })
  } catch (e) {
    await napiszNaSlacka(ust, `Nie udało się uruchomić agenta: ${e.message}`, ev.thread_ts || ev.ts)
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { blad: 'Tylko POST' })
  const cialo = await surowe(req)
  let d
  try { d = JSON.parse(cialo) } catch { return json(res, 400, { blad: 'Zły JSON' }) }
  const db = baza()
  const ust = await ustawienia(db)

  // Weryfikacja adresu przy zakładaniu aplikacji — wtedy sekret jeszcze nie jest wpisany w panelu.
  if (d.type === 'url_verification') {
    if (ust.slack_sekret && !podpisSlackaOk(ust.slack_sekret, req.headers, cialo)) return json(res, 401, { blad: 'Zły podpis' })
    return json(res, 200, { challenge: d.challenge })
  }
  if (!podpisSlackaOk(ust.slack_sekret, req.headers, cialo)) return json(res, 401, { blad: 'Zły podpis (sprawdź Signing Secret w Ustawieniach panelu)' })
  if (req.headers['x-slack-retry-num']) return json(res, 200, { ok: true, powtorka: true })

  const ev = d.event || {}
  const odCzlowieka = d.type === 'event_callback' && ev.type === 'message' && !ev.bot_id && !ev.subtype
  if (odCzlowieka && (!ust.slack_kanal || ev.channel === ust.slack_kanal)) {
    waitUntil(obsluz(db, ust, ev).catch((e) => console.error('slack:', e)))
  }
  return json(res, 200, { ok: true })
}
