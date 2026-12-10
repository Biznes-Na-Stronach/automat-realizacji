// Uruchomienie zadania w chmurze Claude („Agent realizacji”) przez jego wyzwalacz API.
// Sesja liczy się do limitów Twojego planu Claude (Pro/Max) — to nie jest płatne API.
export async function uruchomAgenta(ust, dane) {
  if (!ust.claude_url || !ust.claude_token) throw new Error('Brak adresu albo tokenu zadania Claude w Ustawieniach panelu')
  // Wystarczy samo ID wyzwalacza (np. trig_…) — pełny adres panel zbuduje sam.
  const surowy = ust.claude_url.trim()
  const adres = /^https?:\/\//.test(surowy) ? surowy : `https://api.anthropic.com/v1/claude_code/routines/${surowy}/fire`
  const r = await fetch(adres, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${ust.claude_token.trim()}`,
      'anthropic-beta': 'experimental-cc-routine-2026-04-01',
      'anthropic-version': '2023-06-01',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ text: JSON.stringify(dane) }),
  })
  const tekst = await r.text()
  if (!r.ok) throw new Error(`Claude odpowiedział ${r.status}: ${tekst.slice(0, 300)}`)
  try { return JSON.parse(tekst) } catch { return { odpowiedz: tekst } }
}

/** Ref projektu Supabase (np. abcdefghijklmnop) — agent potrzebuje go, żeby trafić do właściwej bazy. */
export function refSupabase(url) {
  return (url || '').replace(/^https?:\/\//, '').split('.')[0]
}
