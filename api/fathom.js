// Webhook Fathoma: „transkrypcja gotowa” → materiał w karcie projektu → start agenta.
// Projekt rozpoznajemy po numerze w tytule spotkania (np. „Warsztat wstępny · Firma · #014”),
// a gdy tytuł zmieniono — po mailu klienta wśród zaproszonych.
import { createHmac, timingSafeEqual } from 'node:crypto'
import { baza, ustawienia, json, surowe, SUPABASE_URL } from './_lib/baza.js'
import { uruchomAgenta, refSupabase } from './_lib/claude.js'

export const config = { api: { bodyParser: false } }

function podpisOk(sekret, h, cialo) {
  if (!sekret || !h['webhook-id'] || !h['webhook-timestamp'] || !h['webhook-signature']) return false
  if (Math.abs(Date.now() / 1000 - Number(h['webhook-timestamp'])) > 300) return false
  const klucz = Buffer.from(sekret.replace(/^whsec_/, ''), 'base64')
  const wynik = createHmac('sha256', klucz).update(`${h['webhook-id']}.${h['webhook-timestamp']}.${cialo}`).digest('base64')
  return String(h['webhook-signature']).split(' ').some((p) => {
    const [, s] = p.split(',')
    if (!s) return false
    const a = Buffer.from(s), b = Buffer.from(wynik)
    return a.length === b.length && timingSafeEqual(a, b)
  })
}

export function rodzajSpotkania(tytul) {
  if (/warsztat/i.test(tytul)) return 'warsztat'
  if (/sprint|poprawk/i.test(tytul)) return 'sprint'
  return 'rozmowa'
}

export function numerZTytulu(tytul) {
  const m = String(tytul || '').match(/#\s?0*(\d+)/)
  return m ? Number(m[1]) : null
}

function tekstTranskrypcji(d) {
  if (Array.isArray(d.transcript) && d.transcript.length) {
    return d.transcript.map((t) => `[${t.timestamp || ''}] ${t.speaker?.display_name || 'Osoba'}: ${t.text}`).join('\n')
  }
  return d.default_summary?.markdown_formatted ? `(Brak transkrypcji — podsumowanie Fathoma)\n\n${d.default_summary.markdown_formatted}` : ''
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { blad: 'Tylko POST' })
  const cialo = await surowe(req)
  const db = baza()
  const ust = await ustawienia(db)
  if (!podpisOk(ust.fathom_sekret, req.headers, cialo)) return json(res, 401, { blad: 'Zły podpis (sprawdź sekret Fathoma w Ustawieniach panelu)' })

  let d
  try { d = JSON.parse(cialo) } catch { return json(res, 400, { blad: 'Zły JSON' }) }
  const tytul = d.meeting_title || d.title || 'Spotkanie'
  const rodzaj = rodzajSpotkania(tytul)

  // 1) numer w tytule, 2) mail klienta wśród zaproszonych
  let projekt = null
  const numer = numerZTytulu(tytul)
  if (numer) projekt = (await db.from('projekty').select('id, numer, klient').eq('id', numer).maybeSingle()).data
  if (!projekt) {
    const maile = (d.calendar_invitees || []).map((i) => (i.email || '').toLowerCase()).filter(Boolean)
    if (maile.length) {
      projekt = (await db.from('projekty').select('id, numer, klient').in('email_klienta', maile)
        .order('utworzono', { ascending: false }).limit(1).maybeSingle()).data
    }
  }

  if (!projekt) {
    await db.from('wiadomosci').insert({ kierunek: 'do_wykonawcy', tresc: `Nagranie „${tytul}” nie pasuje do żadnego projektu. Dodaj w tytule spotkania numer projektu (np. #001) albo mail klienta w karcie projektu.` })
    return json(res, 200, { ok: true, projekt: null })
  }

  const { error } = await db.from('materialy').insert({
    projekt_id: projekt.id, rodzaj, tytul, tresc: tekstTranskrypcji(d), zrodlo: 'fathom', zewnetrzne_id: String(d.recording_id || req.headers['webhook-id']),
  })
  if (error && error.code === '23505') return json(res, 200, { ok: true, duplikat: true }) // Fathom ponowił wysyłkę

  if (rodzaj === 'rozmowa') {
    await db.from('wiadomosci').insert({ projekt_id: projekt.id, kierunek: 'do_wykonawcy', tresc: `Zapisałem nagranie „${tytul}” w karcie projektu ${projekt.numer}. To nie warsztat ani sprint, więc agent czeka.` })
    return json(res, 200, { ok: true })
  }

  await db.from('wiadomosci').insert({ projekt_id: projekt.id, kierunek: 'do_wykonawcy', tresc: `Transkrypcja „${tytul}” jest w karcie projektu ${projekt.numer}. Uruchamiam agenta — odezwę się tutaj.` })
  try {
    await uruchomAgenta(ust, { projekt: projekt.id, zdarzenie: rodzaj, supabase_projekt: refSupabase(SUPABASE_URL) })
  } catch (e) {
    await db.from('wiadomosci').insert({ projekt_id: projekt.id, kierunek: 'do_wykonawcy', tresc: `Nie udało się uruchomić agenta: ${e.message}` })
  }
  return json(res, 200, { ok: true, projekt: projekt.numer })
}
