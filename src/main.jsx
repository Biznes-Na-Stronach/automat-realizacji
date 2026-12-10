import { createRoot } from 'react-dom/client'
import { createClient } from '@supabase/supabase-js'
import App from './App.jsx'
import './style.css'

const root = createRoot(document.getElementById('root'))

fetch('/api/config')
  .then((r) => r.json())
  .then((c) => {
    if (!c.supabaseUrl) throw new Error(c.blad || 'Brak konfiguracji')
    const supabase = createClient(c.supabaseUrl, c.kluczPubliczny)
    root.render(<App supabase={supabase} />)
  })
  .catch((e) => {
    root.render(<div className="w logowanie"><h1>Panel nie jest jeszcze skonfigurowany</h1><p className="blad">{e.message}</p>
      <p className="male">Sprawdź zmienne SUPABASE_URL, SUPABASE_ANON_KEY i SUPABASE_SERVICE_ROLE_KEY w Vercelu (Settings → Environment Variables) i wdroż ponownie.</p></div>)
  })
