// Podgląd projektu strony (HTML od agenta) pod linkiem z tokenem — można go wysłać klientowi.
// Strona działa w piaskownicy (CSP sandbox): nie ma dostępu do sesji panelu.
import { baza } from './_lib/baza.js'

export default async function handler(req, res) {
  const { w, t } = req.query || {}
  const db = baza()
  const { data } = await db.from('wyniki').select('html, projekty(token_podgladu)').eq('id', Number(w)).maybeSingle()
  if (!data?.html || !t || data.projekty?.token_podgladu !== t) {
    res.statusCode = 404
    return res.end('Nie ma takiego podglądu.')
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.setHeader('Content-Security-Policy', 'sandbox allow-scripts allow-popups allow-forms')
  res.setHeader('X-Robots-Tag', 'noindex')
  res.setHeader('Cache-Control', 'no-store')
  res.end(data.html)
}
