// Opublikowana strona klienta: z bazy, pod adresem panel/s/<numer>/… albo pod domeną klienta (middleware.js).
import { baza } from './_lib/baza.js'

const nieMa = (res) => { res.statusCode = 404; res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end('<!doctype html><meta charset="utf-8"><title>Nie znaleziono</title><p style="font:16px system-ui;padding:40px">Nie ma takiej strony.</p>') }

export default async function handler(req, res) {
  const { projekt, host } = req.query || {}
  const sciezka = String(req.query?.sciezka || '').toLowerCase().replace(/^\/+|\/+$/g, '').replace(/\.html$/, '')
  const db = baza()
  let p = null
  if (projekt) p = (await db.from('projekty').select('id').eq('id', Number(projekt)).maybeSingle()).data
  else if (host) p = (await db.from('projekty').select('id').eq('domena', String(host).toLowerCase().replace(/^www\./, '')).maybeSingle()).data
  if (!p) return nieMa(res)
  const { data } = await db.from('strony').select('html').eq('projekt_id', p.id).eq('sciezka', sciezka).maybeSingle()
  if (!data) return nieMa(res)
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300')
  // Pod adresem panelu strona działa w piaskownicy: jej skrypty nie mają dostępu do sesji panelu.
  if (projekt) res.setHeader('Content-Security-Policy', 'sandbox allow-scripts allow-forms allow-popups allow-top-navigation-by-user-activation')
  res.end(data.html)
}
