// Formularz kontaktowy z opublikowanej strony: zapis w bazie i wiadomość na Slacka.
import { baza, json } from './_lib/baza.js'

const podziekowanie = (powrot) => `<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Dziękujemy</title>
<body style="font:18px/1.6 system-ui,sans-serif;max-width:560px;margin:15vh auto;padding:0 20px"><h1 style="font-size:28px">Dziękujemy, wiadomość dotarła.</h1>
<p>Odezwiemy się najszybciej, jak to możliwe.</p><p><a href="${powrot}">Wróć na stronę</a></p></body></html>`

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { blad: 'Tylko POST' })
  const d = typeof req.body === 'object' && req.body ? req.body : {}
  const powrot = /^\/[\w\-/]*$/.test(String(req.headers.referer || '').replace(/^https?:\/\/[^/]+/, '')) ? String(req.headers.referer).replace(/^https?:\/\/[^/]+/, '') : '/'
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  if (d.strona_www) return res.end(podziekowanie(powrot)) // pułapka na boty
  const db = baza()
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').toLowerCase().replace(/^www\./, '')
  let projekt = Number(d.projekt) || null
  if (!projekt) projekt = (await db.from('projekty').select('id').eq('domena', host).maybeSingle()).data?.id || null
  const pola = Object.fromEntries(Object.entries(d).filter(([k]) => !['projekt', 'strona_www'].includes(k)).map(([k, v]) => [k, String(v).slice(0, 2000)]))
  await db.from('zgloszenia').insert({ projekt_id: projekt, dane: pola })
  const tresc = '*Nowe zapytanie ze strony*\n' + Object.entries(pola).map(([k, v]) => `• ${k}: ${v}`).join('\n')
  await db.from('wiadomosci').insert({ projekt_id: projekt, kierunek: 'do_wykonawcy', tresc })
  res.end(podziekowanie(powrot))
}
