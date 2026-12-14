# Automat realizacji stron (BNS)

Twój własny system, który prowadzi realizację strony od warsztatu z klientem do opublikowanej strony:

**spotkanie (Fathom) → transkrypcja w bazie → agent Claude robi brief, strukturę, teksty i projekt strony → pisze do Ciebie na Slacku → Ty odpisujesz „OK” albo poprawki → agent publikuje stronę na Vercelu → sprinty poprawek tym samym torem.**

Koszty na start: GitHub, Vercel, Supabase, Slack i Fathom — darmowe plany. Agent działa na Twoim abonamencie Claude (Pro albo Max), nie na płatnym API.
Strony klientów to użytek komercyjny, więc wymagają planu Vercel Pro (plan Hobby wystarczy do nauki i testów).

> Pełna instrukcja krok po kroku (z listą kliknięć, wartościami do skopiowania i rozwiązywaniem problemów) jest w materiałach z konsultacji.
> Poniżej skrót.

## Co jest w środku
| Folder | Co to |
|---|---|
| `src/` | panel (karty projektów, wyniki agenta, publikacja, ustawienia) |
| `api/` | adresy, pod które piszą Fathom i Slack, uruchamianie agenta, strony klientów i formularz kontaktowy |
| `supabase/schemat.sql` | cała baza w jednym pliku |
| `agenci/AGENT.md` | instrukcja agenta: co robi po warsztacie, po Twojej odpowiedzi, po sprincie |
| `agenci/kroki/` | 10 promptów procesu realizacji (te same co w wersji półautomatycznej) |

## Instalacja (60–90 minut, raz)
Wszystkie konta zakładaj w jednym profilu przeglądarki i tam też zaloguj się do Claude.

1. **GitHub** — załóż konto i **zaloguj się** (bez logowania nie widać przycisku). Na stronie tego szablonu: **Use this template → Create a new repository** (prywatne).
2. **Supabase** — nowy projekt (region Frankfurt). W sekcji **Data access** zaznacz wszystkie trzy pola, także **Grant API access to new tables automatically**.
   **SQL Editor → New query** → wklej `supabase/schemat.sql` (przycisk „Copy raw file” na GitHubie) → **Run**.
   **Authentication → Users → Add user** z zaznaczonym **Auto Confirm User** — tym kontem zalogujesz się do panelu.
3. **Vercel** — zaloguj się przez GitHub → **Add New → Project** → importuj swoje repo → na tym samym ekranie, przed Deploy, dodaj zmienne:
   - `SUPABASE_URL` — Supabase → Integrations → Data API → API URL, **bez** końcówki `/rest/v1/` (samo `https://twojkod.supabase.co`),
   - `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` — Project Settings → API Keys → zakładka Legacy API keys.

   Zmienne dodawaj w projekcie, nie jako „Shared” w ustawieniach zespołu. → **Deploy**.
   Brak wdrożenia produkcyjnego? **Deployments → Create Deployment →** wpisz `main` **→ Create Production Deployment**.
   Panel otwieraj pod najkrótszym adresem z Overview → Domains (`nazwa-projektu.vercel.app`) albo własną domeną. Po zalogowaniu: **Ustawienia → Zapisz**.
4. **Domena panelu (opcjonalnie)** — Vercel → Settings → Domains → `panel.twojadomena.pl`; u rejestratora (np. LH.pl) rekord CNAME `panel` z wartością podaną przez Vercel.
   Potem w panelu **Ustawienia → Zapisz**.
5. **Slack** — nowy workspace i kanał `#realizacje`. Panel → Ustawienia → skopiuj manifest → `api.slack.com/apps` → **Create New App → From a manifest** →
   okienko „…is ready” pomiń → **Go to App Settings** → **Install to Workspace**. Do panelu wklej: Bot User OAuth Token (`xoxb-…`), Signing Secret, ID kanału.
   W kanale: `/invite @Agent realizacji`. **Wyślij test na Slacka**.
6. **Fathom** — Settings → API Access → **Add** → **Generate Api Key** (nie „Create Public App”). Klucz i sekret widać tylko raz:
   sekret webhooka (`whsec_…`) wklej w panelu. Potem **Continue → Add Webhook**: Destination URL z panelu, „My Recordings”, zaznaczony Transcript → **Create Webhook**.
7. **Claude** — claude.ai → Settings → Connectors → **Supabase** (to samo konto co w kroku 2). W `claude.ai/code` połącz GitHub i zainstaluj Claude GitHub App.
   `claude.ai/code/routines` → **New task → Set up manually**: treść z panelu (Ustawienia), Trigger **API**, Repository = Twoje repo (**nie** „None”),
   z konektorów zostaw tylko Supabase → **Create**. Potem **Edit** → skopiuj Fire URL i Token → wklej w panelu → **Zapisz → Test agenta**.
   Po 1–2 minutach na Slacku: „Agent działa”.

## Jak pracujesz
1. Panel → **Nowy projekt** (karta klienta) → wgraj logo i zdjęcia.
2. Spotkania w kalendarzu zakładaj z tytułami z karty projektu, np. `Warsztat wstępny · Firma · #001` — po numerze system wie, czyje to nagranie.
   Bez Fathoma: w karcie projektu **Wklej transkrypcję warsztatu → Zapisz i uruchom agenta**.
3. Po warsztacie agent sam rusza i pisze na Slacku. Odpowiadasz w wątku projektu: `OK` albo poprawki.
4. Po Twoim „OK” agent publikuje stronę pod `twój-panel/s/<numer>/`. Domenę klienta wpisujesz w karcie projektu i dodajesz w Vercelu (Settings → Domains).
5. Sprint poprawek: spotkanie z tytułem `Sprint 1 · Firma · #001` → agent spisuje poprawki → Twoje „OK” → wprowadza i publikuje ponownie.

Strona w WordPressie zamiast Vercela: zbuduj ją w Cowork ze skillem `realizacja-strony` na podstawie wyników z panelu.

## Bezpieczeństwo
- Klucz `service_role` i tokeny trzymaj tylko w Vercelu i w panelu. Nigdy w kodzie, nigdy na czacie, nigdy na nagraniu ekranu.
  Klucz pokazał się na ekranie? Wygeneruj nowy (Slack: Revoke All OAuth Tokens → Reinstall; Fathom: nowy klucz; Claude: Regenerate) i podmień w panelu.
- Panel widzi tylko pierwsze konto, które się zalogowało (właściciel).
- Podgląd projektu strony ma link z tajnym tokenem — możesz go wysłać klientowi.
