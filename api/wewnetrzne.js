// Wywołuje baza (trigger), gdy agent zapisze wiadomość „do wykonawcy”: panel wysyła ją na Slacka.
import { baza, ustawienia, json } from './_lib/baza.js'
import { napiszNaSlacka } from './_lib/slack.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { blad: 'Tylko POST' })
  const db = baza()
  const ust = await ustawienia(db)
  if (!ust.sekret_wewnetrzny || req.headers['x-sekret'] !== ust.sekret_wewnetrzny) return json(res, 401, { blad: 'Brak dostępu' })

  const id = req.body?.wiadomosc_id
  const { data: w } = await db.from('wiadomosci').select('id, projekt_id, tresc, wyslano').eq('id', id).maybeSingle()
  if (!w || w.wyslano) return json(res, 200, { ok: true })

  let watek = null
  if (w.projekt_id) {
    const { data: p } = await db.from('projekty').select('id, numer, klient, slack_watek').eq('id', w.projekt_id).single()
    watek = p.slack_watek
    if (!watek) {
      const link = ust.panel_url ? ` · ${ust.panel_url.replace(/\/$/, '')}/#/projekt/${p.id}` : ''
      watek = await napiszNaSlacka(ust, `*Projekt ${p.numer} · ${p.klient}*${link}\nTu rozmawiamy o tym projekcie — odpowiadaj w tym wątku.`)
      await db.from('projekty').update({ slack_watek: watek }).eq('id', p.id)
    }
  }
  const ts = await napiszNaSlacka(ust, w.tresc, watek)
  await db.from('wiadomosci').update({ slack_ts: ts, wyslano: new Date().toISOString() }).eq('id', w.id)
  return json(res, 200, { ok: true })
}
