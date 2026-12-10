# Automat realizacji stron (BNS)

Twój własny system, który prowadzi realizację strony od warsztatu z klientem do gotowego projektu:

**spotkanie (Fathom) → transkrypcja w bazie → agent Claude robi brief, strukturę, teksty i projekt strony → pisze do Ciebie na Slacku → Ty odpisujesz „OK” albo poprawki → budowa w Elementorze (Cowork ze skillem).**

Koszty: GitHub, Vercel, Supabase, Slack i Fathom — darmowe plany. Agent działa na Twoim abonamencie Claude (Pro albo Max), nie na płatnym API.

## Co jest w środku
| Folder | Co to |
|---|---|
| `src/` | panel (karty projektów, wyniki agenta, ustawienia) |
| `api/` | adresy, pod które piszą Fathom i Slack, oraz uruchamianie agenta |
| `supabase/schemat.sql` | cała baza w jednym pliku |
| `agenci/AGENT.md` | instrukcja agenta: co robi po warsztacie, po Twojej odpowiedzi, po sprincie |
| `agenci/kroki/` | 10 promptów procesu realizacji (te same co w wersji półautomatycznej) |

## Instalacja (ok. 60 minut, raz)
1. **GitHub** — załóż konto, na stronie tego szablonu kliknij **Use this template → Create a new repository** (prywatne).
2. **Supabase** — nowy projekt (region Frankfurt). **SQL Editor → New query** → wklej `supabase/schemat.sql` → **Run**.
   **Authentication → Users → Add user** (Auto Confirm) — tym kontem zalogujesz się do panelu.
3. **Vercel** — zaloguj się przez GitHub → **Add New → Project** → importuj swoje repo → dodaj zmienne:
   `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (Supabase → Project Settings → API Keys → Legacy API keys) → **Deploy**.
   Panel otwieraj pod krótkim adresem `nazwa-projektu.vercel.app` albo własną domeną.
4. **Domena (opcjonalnie)** — Vercel → Settings → Domains → `panel.twojadomena.pl`; u rejestratora (np. LH.pl) rekord CNAME `panel` z wartością podaną przez Vercel.
   Potem w panelu **Ustawienia → Zapisz**.
5. **Slack** — nowy workspace i kanał `#realizacje`. Panel → Ustawienia → skopiuj manifest → `api.slack.com/apps` → **Create New App → From a manifest** →
   **Install to Workspace**. Do panelu wklej: Bot User OAuth Token, Signing Secret, ID kanału. W kanale: `/invite @Agent realizacji`.
6. **Fathom** — Settings → API Access → wygeneruj klucz → **Add Webhook**: adres z panelu, „My recordings”, z transkrypcją.
   Sekret webhooka (`whsec_…`) wklej w panelu.
7. **Claude** — Settings → Connectors → podłącz **Supabase**. W `claude.ai/code` podłącz GitHub. Utwórz zadanie w chmurze
   „Agent realizacji”: treść z panelu (Ustawienia), repozytorium = to repo, wyzwalacz **API**. Adres i token wklej w panelu.
   **Test agenta** → na Slacku ma się pojawić „Agent działa”.

## Jak pracujesz
1. Panel → **Nowy projekt** (karta klienta) → wgraj logo i zdjęcia.
2. Spotkania w kalendarzu zakładaj z tytułami z karty projektu, np. `Warsztat wstępny · Firma · #001` — po numerze system wie, czyje to nagranie.
3. Po warsztacie agent sam rusza i pisze na Slacku. Odpowiadasz w wątku projektu.
4. Gotowy projekt budujesz w Cowork ze skillem `realizacja-strony` — agent poda Ci polecenie do wklejenia.

## Bezpieczeństwo
- Klucz `service_role` i tokeny trzymaj tylko w Vercelu i w panelu. Nigdy w kodzie, nigdy na czacie.
- Panel widzi tylko pierwsze konto, które się zalogowało (właściciel).
- Podgląd projektu strony ma link z tajnym tokenem — możesz go wysłać klientowi.
