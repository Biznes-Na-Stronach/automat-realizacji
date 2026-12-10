// Wysyłka na Slacka botem „Agent realizacji” i sprawdzanie podpisu zdarzeń od Slacka.
import { createHmac, timingSafeEqual } from 'node:crypto'

export async function napiszNaSlacka(ust, tekst, watek) {
  if (!ust.slack_token || !ust.slack_kanal) throw new Error('Brak tokenu Slacka albo ID kanału w Ustawieniach panelu')
  const r = await fetch('https://slack.com/api/chat.postMessage', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8', Authorization: `Bearer ${ust.slack_token}` },
    body: JSON.stringify({ channel: ust.slack_kanal, text: tekst, thread_ts: watek || undefined, unfurl_links: false }),
  })
  const d = await r.json()
  if (!d.ok) throw new Error('Slack: ' + d.error)
  return d.ts
}

export function podpisSlackaOk(sekret, naglowki, cialo) {
  if (!sekret) return false
  const ts = naglowki['x-slack-request-timestamp']
  const podpis = naglowki['x-slack-signature'] || ''
  if (!ts || Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false
  const oczekiwany = 'v0=' + createHmac('sha256', sekret).update(`v0:${ts}:${cialo}`).digest('hex')
  const a = Buffer.from(oczekiwany), b = Buffer.from(podpis)
  return a.length === b.length && timingSafeEqual(a, b)
}
