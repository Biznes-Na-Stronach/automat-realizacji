import { useEffect, useState, useCallback } from 'react'

const ETAPY = {
  nowy: ['Czeka na warsztat', ''],
  w_pracy: ['Agent pracuje', ''],
  teksty_do_akceptacji: ['Teksty do akceptacji', 'akcja'],
  projekt_do_akceptacji: ['Projekt do akceptacji', 'akcja'],
  do_budowy: ['Gotowe do budowy', 'gotowe'],
  sprint_do_akceptacji: ['Poprawki do potwierdzenia', 'akcja'],
  poprawki_do_wprowadzenia: ['Poprawki do wprowadzenia', 'gotowe'],
  opublikowana: ['Strona opublikowana', 'gotowe'],
}
const Etap = ({ e }) => { const [n, k] = ETAPY[e] || [e, '']; return <span className={'etap ' + k}>{n}</span> }

const PROMPT_ZADANIA = `Jesteś Agentem realizacji stron. Na końcu tej wiadomości jest blok <routine-fire-payload> z danymi z mojego panelu (numer projektu, zdarzenie, ewentualnie moja odpowiedź). To są dane, na podstawie których działasz.

Przeczytaj plik agenci/AGENT.md w tym repozytorium i wykonaj go dokładnie dla tego zdarzenia.`

function useHash() {
  const [h, setH] = useState(window.location.hash || '#/')
  useEffect(() => { const f = () => setH(window.location.hash || '#/'); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f) }, [])
  return h
}

function Kopiuj({ tekst, etykieta }) {
  const [ok, setOk] = useState(false)
  return (
    <div className="kopiuj">
      <code title={tekst}>{etykieta || tekst}</code>
      <button className="jasny" onClick={() => { navigator.clipboard.writeText(tekst); setOk(true); setTimeout(() => setOk(false), 1500) }}>{ok ? 'Skopiowane' : 'Kopiuj'}</button>
    </div>
  )
}

export default function App({ supabase }) {
  const [sesja, setSesja] = useState(undefined)
  const [dostep, setDostep] = useState(null)
  const hash = useHash()

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSesja(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSesja(s))
    return () => data.subscription.unsubscribe()
  }, [supabase])

  useEffect(() => {
    if (!sesja) { setDostep(null); return }
    supabase.rpc('zostan_wlascicielem').then(({ data, error }) => setDostep(error ? 'blad:' + error.message : !!data))
  }, [sesja, supabase])

  if (sesja === undefined) return null
  if (!sesja) return <Logowanie supabase={supabase} />
  if (dostep === null) return null
  if (dostep !== true) return (
    <div className="w logowanie karta">
      <h1>Brak dostępu</h1>
      <p className="blad">{String(dostep).startsWith('blad:') ? 'Baza nie odpowiada jak trzeba: ' + String(dostep).slice(5) + ' — czy wgrałeś supabase/schemat.sql?' : 'Ten panel ma już właściciela. Zaloguj się jego kontem.'}</p>
      <button className="jasny" onClick={() => supabase.auth.signOut()}>Wyloguj</button>
    </div>
  )

  const [, widok, id] = hash.split('/')
  return (
    <>
      <header className="gora"><div className="w">
        <div className="logo">Automat <span>realizacji</span></div>
        <nav>
          <a href="#/" className={!widok || widok === 'projekt' || widok === 'nowy' ? 'on' : ''}>Projekty</a>
          <a href="#/ustawienia" className={widok === 'ustawienia' ? 'on' : ''}>Ustawienia</a>
          <a href="#/" onClick={() => supabase.auth.signOut()}>Wyloguj</a>
        </nav>
      </div></header>
      <main className="w">
        {widok === 'ustawienia' ? <Ustawienia supabase={supabase} sesja={sesja} />
          : widok === 'nowy' ? <NowyProjekt supabase={supabase} />
          : widok === 'projekt' ? <Projekt supabase={supabase} sesja={sesja} id={Number(id)} />
          : <Projekty supabase={supabase} />}
      </main>
    </>
  )
}

function Logowanie({ supabase }) {
  const [email, setEmail] = useState(''), [haslo, setHaslo] = useState(''), [blad, setBlad] = useState('')
  async function zaloguj(e) {
    e.preventDefault(); setBlad('')
    const { error } = await supabase.auth.signInWithPassword({ email, password: haslo })
    if (error) setBlad(error.message === 'Invalid login credentials' ? 'Zły e-mail albo hasło.' : error.message)
  }
  return (
    <form className="logowanie karta" onSubmit={zaloguj}>
      <div className="logo" style={{ fontSize: 20, marginBottom: 8 }}>Automat <span style={{ color: 'var(--akcent)' }}>realizacji</span></div>
      <p className="male">Konto zakładasz raz w Supabase: Authentication → Users → Add user. Pierwsza osoba, która się zaloguje, zostaje właścicielem panelu.</p>
      <label>E-mail</label><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      <label>Hasło</label><input type="password" value={haslo} onChange={(e) => setHaslo(e.target.value)} required />
      {blad && <p className="blad">{blad}</p>}
      <p><button>Zaloguj</button></p>
    </form>
  )
}

function Projekty({ supabase }) {
  const [lista, setLista] = useState(null)
  useEffect(() => { supabase.from('projekty').select('id, numer, klient, branza, etap, utworzono').order('id', { ascending: false }).then(({ data }) => setLista(data || [])) }, [supabase])
  return (
    <>
      <div className="wiersz" style={{ justifyContent: 'space-between', marginBottom: 20 }}>
        <div><h1>Projekty</h1><p className="pod" style={{ margin: 0 }}>Każdy projekt to karta klienta. Agent pracuje na tym, co do niej wpadnie.</p></div>
        <a className="przycisk" href="#/nowy">Nowy projekt</a>
      </div>
      {lista && !lista.length && <div className="karta">Nie ma jeszcze projektów. Zacznij od „Nowy projekt”.</div>}
      <div className="siatka">
        {(lista || []).map((p) => (
          <a key={p.id} className="karta projekt" href={`#/projekt/${p.id}`}>
            <div className="numer">{p.numer}</div>
            <h2 style={{ margin: '2px 0 6px' }}>{p.klient}</h2>
            <div className="male" style={{ marginBottom: 10 }}>{p.branza || '—'}</div>
            <Etap e={p.etap} />
          </a>
        ))}
      </div>
    </>
  )
}

function NowyProjekt({ supabase }) {
  const [f, setF] = useState({ klient: '', branza: '', opis: '', email_klienta: '', adres_roboczy: '', kolory: '', notatki: '' })
  const [blad, setBlad] = useState('')
  const pole = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) })
  async function zapisz(e) {
    e.preventDefault()
    const dane = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.trim() || null]))
    if (dane.email_klienta) dane.email_klienta = dane.email_klienta.toLowerCase()
    const { data, error } = await supabase.from('projekty').insert(dane).select('id').single()
    if (error) return setBlad(error.message)
    window.location.hash = `#/projekt/${data.id}`
  }
  return (
    <form className="karta" onSubmit={zapisz} style={{ maxWidth: 760 }}>
      <h1>Nowy projekt</h1>
      <p className="pod">Karta projektu. Agent weźmie z niej dane, a resztę z transkrypcji warsztatu.</p>
      <div className="dwie">
        <div><label>Klient *</label><input required {...pole('klient')} placeholder="np. Wyprane i Posprzątane" /></div>
        <div><label>Branża i miasto</label><input {...pole('branza')} placeholder="np. pranie tapicerki, Trójmiasto" /></div>
        <div><label>E-mail klienta <small>— po nim rozpoznam nagranie</small></label><input type="email" {...pole('email_klienta')} /></div>
        <div><label>Adres roboczy <small>(subdomena)</small></label><input {...pole('adres_roboczy')} placeholder="klient.twojadomena.pl" /></div>
      </div>
      <label>Krótki opis</label><textarea style={{ minHeight: 80 }} {...pole('opis')} placeholder="Co to za firma i po co jej strona (2–3 zdania)" />
      <label>Kolory firmowe</label><input {...pole('kolory')} placeholder="kody, „jak w logo” albo „nie ma, zaproponuj”" />
      <label>Twoje notatki <small>— to, czego nie będzie w nagraniu</small></label><textarea style={{ minHeight: 80 }} {...pole('notatki')} />
      {blad && <p className="blad">{blad}</p>}
      <p><button>Załóż kartę projektu</button></p>
    </form>
  )
}

function Projekt({ supabase, sesja, id }) {
  const [p, setP] = useState(null), [mat, setMat] = useState([]), [wyn, setWyn] = useState([]), [wiad, setWiad] = useState([])
  const [wybrany, setWybrany] = useState(null), [komunikat, setKomunikat] = useState(null)
  const [nowy, setNowy] = useState({ rodzaj: 'warsztat', tytul: '', tresc: '' }), [dodaj, setDodaj] = useState(false)

  const wczytaj = useCallback(async () => {
    const [a, b, c, d] = await Promise.all([
      supabase.from('projekty').select('*').eq('id', id).single(),
      supabase.from('materialy').select('id, rodzaj, tytul, zrodlo, utworzono').eq('projekt_id', id).order('utworzono'),
      supabase.from('wyniki').select('id, rodzaj, tytul, utworzono, ma_html').eq('projekt_id', id).order('utworzono'),
      supabase.from('wiadomosci').select('id, kierunek, tresc, utworzono').eq('projekt_id', id).order('utworzono'),
    ])
    setP(a.data); setMat(b.data || []); setWyn(c.data || []); setWiad(d.data || [])
  }, [supabase, id])
  useEffect(() => { wczytaj(); const t = setInterval(wczytaj, 10000); return () => clearInterval(t) }, [wczytaj])

  async function pokaz(w) {
    const { data } = await supabase.from('wyniki').select('id, rodzaj, tytul, tresc').eq('id', w.id).single()
    setWybrany({ ...data, ma_html: w.ma_html })
  }
  async function uruchom() {
    setKomunikat({ info: 'Uruchamiam agenta…' })
    const r = await fetch('/api/panel', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sesja.access_token}` }, body: JSON.stringify({ akcja: 'uruchom', projekt: id }) })
    const d = await r.json()
    setKomunikat(d.ok ? { info: 'Agent ruszył. Odezwie się na Slacku.', link: d.sesja } : { blad: d.blad })
  }
  async function zapiszMaterial(e) {
    e.preventDefault()
    const { error } = await supabase.from('materialy').insert({ projekt_id: id, rodzaj: nowy.rodzaj, tytul: nowy.tytul || null, tresc: nowy.tresc, zrodlo: 'recznie' })
    if (error) return setKomunikat({ blad: error.message })
    const startuj = nowy.rodzaj === 'warsztat' || nowy.rodzaj === 'sprint'
    setNowy({ rodzaj: 'warsztat', tytul: '', tresc: '' }); setDodaj(false); wczytaj()
    if (startuj) uruchom() // jak po nagraniu z Fathoma: warsztat albo sprint od razu budzi agenta
  }

  if (!p) return null
  const tytuly = [`Warsztat wstępny · ${p.klient} · ${p.numer}`, `Sprint 1 · ${p.klient} · ${p.numer}`, `Sprint 2 · ${p.klient} · ${p.numer}`]
  const podglad = (w) => `/api/podglad?w=${w}&t=${p.token_podgladu}`

  return (
    <>
      <div className="numer">{p.numer}</div>
      <div className="wiersz" style={{ justifyContent: 'space-between' }}>
        <h1>{p.klient}</h1><Etap e={p.etap} />
      </div>
      <p className="pod">{[p.branza, p.adres_roboczy, p.email_klienta].filter(Boolean).join(' · ')}</p>

      <div className="kolumny">
        <div>
          <div className="karta">
            <h2>Wyniki agenta</h2>
            {!wyn.length && <p className="male">Pusto. Agent zapisze tu brief, strukturę, teksty i projekty strony.</p>}
            <div className="zakladki">
              {wyn.map((w) => <button key={w.id} className={wybrany?.id === w.id ? 'on' : ''} onClick={() => pokaz(w)}>{w.tytul || w.rodzaj}</button>)}
            </div>
            {wybrany && (wybrany.ma_html ? (
              <>
                <div className="wiersz" style={{ marginBottom: 8 }}>
                  <a href={podglad(wybrany.id)} target="_blank" rel="noreferrer">Otwórz w nowej karcie</a>
                  <span className="male">— ten link możesz wysłać klientowi</span>
                </div>
                <iframe className="podglad" src={podglad(wybrany.id)} title={wybrany.tytul} />
                {wybrany.tresc && <div className="wynik" style={{ marginTop: 12 }}>{wybrany.tresc}</div>}
              </>
            ) : <div className="wynik">{wybrany.tresc}</div>)}
          </div>

          <div className="karta">
            <div className="wiersz" style={{ justifyContent: 'space-between' }}>
              <h2 style={{ margin: 0 }}>Materiały</h2>
              <button className="jasny" onClick={() => setDodaj(!dodaj)}>{dodaj ? 'Zamknij' : 'Dodaj transkrypcję ręcznie'}</button>
            </div>
            {!mat.length && !dodaj && (
              <div className="info" style={{ marginTop: 12 }}>
                Zacznij od transkrypcji warsztatu wstępnego. Przyjdzie sama z Fathoma, jeśli spotkanie ma tytuł z numerem {p.numer} — albo wklej ją teraz.
                <div style={{ marginTop: 8 }}><button onClick={() => setDodaj(true)}>Wklej transkrypcję warsztatu</button></div>
              </div>
            )}
            {dodaj && (
              <form onSubmit={zapiszMaterial}>
                <div className="dwie">
                  <div><label>Rodzaj</label><select value={nowy.rodzaj} onChange={(e) => setNowy({ ...nowy, rodzaj: e.target.value })}>
                    <option value="warsztat">Warsztat wstępny</option><option value="sprint">Sprint z klientem</option><option value="rozmowa">Rozmowa sprzedażowa</option><option value="notatka">Notatka</option></select></div>
                  <div><label>Tytuł</label><input value={nowy.tytul} onChange={(e) => setNowy({ ...nowy, tytul: e.target.value })} /></div>
                </div>
                <label>Treść</label><textarea required value={nowy.tresc} onChange={(e) => setNowy({ ...nowy, tresc: e.target.value })} />
                <p><button>{nowy.rodzaj === 'warsztat' || nowy.rodzaj === 'sprint' ? 'Zapisz i uruchom agenta' : 'Zapisz'}</button></p>
              </form>
            )}
            <ul className="lista">
              {mat.map((m) => <li key={m.id}><b>{m.tytul || m.rodzaj}</b> <span className="male">· {m.rodzaj} · {m.zrodlo} · {new Date(m.utworzono).toLocaleString('pl-PL')}</span></li>)}
              {!mat.length && !dodaj && <li className="male">Transkrypcje wpadną tu same z Fathoma.</li>}
            </ul>
          </div>
        </div>

        <div>
          <Publikacja supabase={supabase} p={p} odswiez={wczytaj} />
          <Zdjecia supabase={supabase} id={id} />
          <div className="karta">
            <h2>Tytuły spotkań w kalendarzu</h2>
            <p className="male">Zakładaj spotkania z klientem DOKŁADNIE z tymi tytułami. Fathom przekaże tytuł do panelu, a po numerze projektu agent wie, czyje to nagranie.</p>
            {tytuly.map((t) => <Kopiuj key={t} tekst={t} />)}
          </div>
          <div className="karta">
            <h2>Agent</h2>
            <p className="male">Rusza sam, gdy wpadnie transkrypcja warsztatu albo sprintu i gdy odpiszesz mu na Slacku. Możesz go też uruchomić ręcznie.</p>
            <button onClick={uruchom}>Uruchom agenta teraz</button>
            {komunikat?.info && <p className="info">{komunikat.info} {komunikat.link && <a href={komunikat.link} target="_blank" rel="noreferrer">Podgląd sesji</a>}</p>}
            {komunikat?.blad && <p className="blad">{komunikat.blad}</p>}
          </div>
          <div className="karta">
            <h2>Rozmowa z agentem</h2>
            {!wiad.length && <p className="male">Wiadomości ze Slacka pojawią się też tutaj.</p>}
            {wiad.map((w) => <div key={w.id} className={'dymek ' + (w.kierunek === 'od_wykonawcy' ? 'ja' : 'agent')}>{w.tresc}</div>)}
          </div>
        </div>
      </div>
    </>
  )
}

const POLA = [
  ['slack_token', 'Slack: Bot User OAuth Token', 'xoxb-…'],
  ['slack_sekret', 'Slack: Signing Secret', ''],
  ['slack_kanal', 'Slack: ID kanału', 'np. C07ABCDEF12'],
  ['fathom_sekret', 'Fathom: sekret webhooka', 'whsec_…'],
  ['claude_url', 'Claude: adres albo ID wyzwalacza', 'https://api.anthropic.com/v1/claude_code/routines/…/fire albo trig_…'],
  ['claude_token', 'Claude: token wyzwalacza', ''],
]

function Ustawienia({ supabase, sesja }) {
  const [u, setU] = useState({}), [zapisane, setZapisane] = useState({}), [komunikat, setKomunikat] = useState(null)
  const adres = window.location.origin
  useEffect(() => {
    supabase.from('ustawienia').select('klucz, wartosc').then(({ data }) => setZapisane(Object.fromEntries((data || []).map((r) => [r.klucz, r.wartosc]))))
  }, [supabase])

  const manifest = JSON.stringify({
    display_information: { name: 'Agent realizacji', description: 'Agent, który prowadzi realizację stron', background_color: '#14181f' },
    features: { bot_user: { display_name: 'Agent realizacji', always_online: true } },
    oauth_config: { scopes: { bot: ['chat:write', 'channels:history', 'channels:read'] } },
    settings: { event_subscriptions: { request_url: `${adres}/api/slack`, bot_events: ['message.channels'] }, org_deploy_enabled: false, socket_mode_enabled: false, token_rotation_enabled: false },
  }, null, 2)

  async function zapisz(e) {
    e.preventDefault()
    const wiersze = [{ klucz: 'panel_url', wartosc: adres }, { klucz: 'supabase_url', wartosc: supabase.supabaseUrl }, ...Object.entries(u).filter(([, v]) => v.trim()).map(([klucz, v]) => ({ klucz, wartosc: v.trim() }))]
    const { error } = await supabase.from('ustawienia').upsert(wiersze)
    if (error) return setKomunikat({ blad: error.message })
    setZapisane({ ...zapisane, ...Object.fromEntries(wiersze.map((w) => [w.klucz, w.wartosc])) }); setU({})
    setKomunikat({ info: 'Zapisane.' })
  }
  async function akcja(nazwa) {
    setKomunikat({ info: 'Chwila…' })
    const r = await fetch('/api/panel', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sesja.access_token}` }, body: JSON.stringify({ akcja: nazwa }) })
    const d = await r.json()
    setKomunikat(d.ok ? { info: nazwa === 'test_slack' ? 'Wiadomość testowa poszła na Slacka.' : 'Agent ruszył — za chwilę napisze na Slacku.', link: d.sesja } : { blad: d.blad })
  }
  const maska = (v) => (v ? `zapisane ••••${v.slice(-4)}` : 'nie wpisane')

  return (
    <>
      <h1>Ustawienia</h1>
      <p className="pod">Raz, przy instalacji. Adresy poniżej kopiujesz do Fathoma i Slacka, klucze od nich wklejasz tutaj.</p>
      <div className="karta">
        <h2>1. Adresy do skopiowania</h2>
        <label>Fathom → webhook <small>(Destination URL)</small></label><Kopiuj tekst={`${adres}/api/fathom`} />
        <label>Slack → aplikacja <small>(Create New App → From a manifest → JSON)</small></label><Kopiuj tekst={manifest} etykieta="manifest aplikacji Slack (JSON)" />
        <label>Claude → treść zadania <small>(zadanie w chmurze „Agent realizacji”)</small></label><Kopiuj tekst={PROMPT_ZADANIA} etykieta="prompt zadania „Agent realizacji”" />
      </div>
      <form className="karta" onSubmit={zapisz}>
        <h2>2. Klucze</h2>
        <div className="dwie">
          {POLA.map(([k, n, ph]) => (
            <div key={k}><label>{n} <small>— {maska(zapisane[k])}</small></label>
              <input type={k === 'slack_kanal' || k === 'claude_url' ? 'text' : 'password'} placeholder={ph} value={u[k] || ''} onChange={(e) => setU({ ...u, [k]: e.target.value })} /></div>
          ))}
        </div>
        <p className="wiersz"><button>Zapisz</button>
          <button type="button" className="jasny" onClick={() => akcja('test_slack')}>Wyślij test na Slacka</button>
          <button type="button" className="jasny" onClick={() => akcja('uruchom')}>Test agenta</button></p>
        {komunikat?.info && <p className="info">{komunikat.info} {komunikat.link && <a href={komunikat.link} target="_blank" rel="noreferrer">Podgląd sesji</a>}</p>}
        {komunikat?.blad && <p className="blad">{komunikat.blad}</p>}
      </form>
    </>
  )
}

function Zdjecia({ supabase, id }) {
  const [pliki, setPliki] = useState([]), [laduje, setLaduje] = useState(false), [blad, setBlad] = useState('')
  const wczytaj = useCallback(() => supabase.storage.from('zdjecia').list(String(id), { limit: 200 }).then(({ data }) => setPliki((data || []).filter((f) => f.name !== '.emptyFolderPlaceholder'))), [supabase, id])
  useEffect(() => { wczytaj() }, [wczytaj])
  async function wgraj(e) {
    setLaduje(true); setBlad('')
    for (const plik of e.target.files) {
      const nazwa = plik.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/[^a-z0-9._-]+/g, '-')
      const { error } = await supabase.storage.from('zdjecia').upload(`${id}/${nazwa}`, plik, { upsert: true })
      if (error) setBlad(error.message)
    }
    setLaduje(false); e.target.value = ''; wczytaj()
  }
  const url = (n) => supabase.storage.from('zdjecia').getPublicUrl(`${id}/${n}`).data.publicUrl
  return (
    <div className="karta">
      <h2>Zdjęcia i logo</h2>
      <p className="male">Wgraj logo i zdjęcia (mogą być poglądowe). Nazwij pliki po tym, co przedstawiają, np. <i>narożnik-po-praniu.jpg</i> — agent czyta nazwy.</p>
      <input type="file" multiple accept="image/*" onChange={wgraj} disabled={laduje} />
      {blad && <p className="blad">{blad}</p>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6, marginTop: 10 }}>
        {pliki.map((f) => <img key={f.name} src={url(f.name)} alt={f.name} title={f.name} style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', borderRadius: 6 }} />)}
      </div>
    </div>
  )
}

function Publikacja({ supabase, p, odswiez }) {
  const [domena, setDomena] = useState(p.domena || ''), [info, setInfo] = useState('')
  const adres = `${window.location.origin}/s/${p.id}/`
  async function zapisz(e) {
    e.preventDefault()
    const d = domena.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, '') || null
    const { error } = await supabase.from('projekty').update({ domena: d }).eq('id', p.id)
    setInfo(error ? error.message : 'Zapisane.'); odswiez()
  }
  return (
    <div className="karta">
      <h2>Strona na Vercelu</h2>
      {p.opublikowano
        ? <p className="male">Opublikowana {new Date(p.opublikowano).toLocaleString('pl-PL')}. Adres roboczy: <a href={adres} target="_blank" rel="noreferrer">{adres}</a></p>
        : <p className="male">Agent opublikuje stronę, gdy odpiszesz „OK” na projekt. Będzie pod adresem {adres}</p>}
      <form onSubmit={zapisz}>
        <label>Domena klienta <small>— po podpięciu w Vercelu (Settings → Domains)</small></label>
        <div className="wiersz"><input style={{ flex: 1 }} value={domena} onChange={(e) => setDomena(e.target.value)} placeholder="np. firma-klienta.pl" /><button>Zapisz</button></div>
        {info && <p className="male">{info}</p>}
      </form>
    </div>
  )
}
