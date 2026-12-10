// Jeden projekt Vercela obsługuje panel i opublikowane strony klientów.
// Panel: adresy *.vercel.app, panel.* albo PANEL_DOMENA. Każda inna domena podpięta w Vercelu = strona klienta z bazy.
import { rewrite } from '@vercel/functions'

export const config = { matcher: ['/((?!api/|assets/).*)'] }

export default function middleware(request) {
  const url = new URL(request.url)
  const host = url.hostname.toLowerCase()
  const panel = host.endsWith('.vercel.app') || host.startsWith('panel.') || host === 'localhost' ||
    (process.env.PANEL_DOMENA && host === process.env.PANEL_DOMENA.toLowerCase())
  const s = url.pathname.match(/^\/s\/(\d+)(\/.*)?$/)
  if (panel) {
    if (!s) return
    if (!s[2]) return Response.redirect(new URL(`/s/${s[1]}/`, url), 308)
    return rewrite(new URL(`/api/strona?projekt=${s[1]}&sciezka=${encodeURIComponent(s[2].slice(1))}`, url))
  }
  return rewrite(new URL(`/api/strona?host=${encodeURIComponent(host)}&sciezka=${encodeURIComponent(url.pathname.slice(1))}`, url))
}
