# Krok 9. Budowa w Elementorze

Poniżej jest polecenie tego kroku. Wykonaj je DOKŁADNIE tak, jakby użytkownik właśnie wkleił je jako wiadomość („ja”, „mnie”, „moje” = użytkownik). Nie skracaj go i nie pomijaj żadnego punktu.

„[adres roboczy]” = adres roboczy z Karty projektu. Przeczytaj też pliki z references/ wskazane w SKILL.md („Krok 9”). Gdy coś w nich koliduje z tym plikiem, wygrywa ten plik.

---

Projekty zaakceptowane. Zbuduj teraz całą witrynę w Elementorze — stronę główną i wszystkie podstrony —
dokładnie według zaakceptowanych projektów (kod stron, specyfikacja i zdjęcia z tej rozmowy). Pracujesz w kokpicie WordPressa na
stronie [adres roboczy] — w MOJEJ przeglądarce Chrome
(rozszerzenie Claude w Chrome), w której jestem już zalogowany. Nie otwieraj własnej przeglądarki
w aplikacji i nie proś mnie o logowanie. Jeśli nie masz dostępu do mojego Chrome, napisz mi jednym
zdaniem, co mam włączyć, i poczekaj.

MASZ MOJĄ WYRAŹNĄ ZGODĘ na wszystko, co jest potrzebne do budowy na tym adresie roboczym: to moja
własna strona testowa. Instaluj, włączaj i usuwaj wtyczki i motywy z listy poniżej, wgrywaj pliki do
mediów, zmieniaj ustawienia WordPressa, twórz i publikuj strony — bez pytania mnie o pozwolenie.

JEŚLI CZEGOŚ NIE MOŻESZ zrobić sam (np. wgrać pliku płatnej wtyczki), nie zatrzymuj całej pracy:
napisz mi jednym zdaniem, co mam kliknąć, i rób dalej to, co da się zrobić bez tego.

TWARDE ZASADY
- Strona ma być w 100% edytowalna w Elementorze: wyłącznie natywne kontenery (flexbox) i widżety
  (nagłówek, edytor tekstu, przycisk, obraz, lista cen / lista ikon, licznik, galeria, separator,
  odstęp, menu nawigacji). NIGDY widżet „HTML”, „Shortcode” ani wklejanie kodu strony — nawet
  jeśli tak byłoby szybciej. Własny CSS tylko, gdy nie ma innego wyjścia, i wtedy mi o tym napisz.
- Każda sekcja projektu = jeden kontener nadrzędny nazwany w Nawigatorze („01 Hero”, „02 Cennik”…).
- Kolory i czcionki ustaw jako GLOBALNE (Ustawienia witryny) i podpinaj je w widżetach.
- FORMULARZ kontaktowy buduj WYŁĄCZNIE w WPForms (WPForms → Dodaj nowy) i wstaw go na stronę
  widżetem WPForms. Nie używaj widżetu „Formularz” Elementora.
- Nagłówek i stopkę buduj WYŁĄCZNIE w Ultimate Addons for Elementor (dawniej „Elementor Header &
  Footer Builder” — to ta sama wtyczka).
- Nie aktualizuj WordPressa, wtyczek ani motywów. Nie instaluj nic spoza listy poniżej.
- Wyjątek: element oznaczony w specyfikacji jako „MODUŁ KODOWANY” (np. kalkulator) wstawiasz jako kod
  w jednym widżecie HTML i wymieniasz go w raporcie. Nic innego nie trafia do widżetu HTML.
- Teksty przepisuj dosłownie z projektu.

KOLEJNOŚĆ
0. Przygotowanie: Ustawienia → Bezpośrednie odnośniki „Nazwa wpisu”; usuń wtyczki Akismet i Hello
   Dolly; wyłącz komentarze; nazwa witryny i slogan. Motyw Astra (+ Astra Pro). Wtyczki włączone:
   Elementor, Elementor Pro, Ultimate Addons for Elementor, Essential Addons, WPForms Pro,
   Converter for Media. LiteSpeed Cache: zainstalowany, ale WYŁĄCZONY. Elementor → Funkcje:
   Kontener (Flexbox) włączony. Pomijaj kreatory konfiguracji. O brakujące pliki płatnych wtyczek
   (Elementor Pro, WPForms Pro, Astra Pro) poproś mnie jedną wiadomością. Napisz, co zastałeś
   i co zmieniłeś.
1. Media: wgraj SAM zdjęcia projektu do biblioteki mediów pod oryginalnymi nazwami, z tekstem
   alternatywnym po polsku. Dopiero jeśli naprawdę nie możesz ich wgrać, daj mi jedną paczkę .zip
   ze wszystkimi zdjęciami, napisz, że mam ją przeciągnąć do Media → Dodaj plik, i w tym czasie rób
   dalej to, co da się zrobić bez zdjęć. O adres e-mail do powiadomień z formularza zapytaj mnie
   raz, na samym początku.
2. Ustawienia witryny Elementora: kolory globalne i czcionki globalne ze specyfikacji; szerokość
   treści 1280 px; styl przycisków. W Astrze (Dostosuj → Globalne) ustaw te same dwie czcionki i kolory.
3. Strony: utwórz jako szkice wszystkie podstrony z mapy strony oraz „Polityka prywatności” (pusta).
   „Strona główna” → układ „Elementor pełna szerokość” → Edytuj w Elementorze.
4. Zbuduj stronę główną sekcja po sekcji, od góry. Sam wybierz najpewniejszą metodę — liczy się wynik:
   natywne, edytowalne widżety. Po KAŻDEJ sekcji: zrzut ekranu, porównanie z projektem, poprawki
   odstępów, rozmiarów i kolorów.
4a. Potem zbuduj po kolei każdą podstronę według jej projektu (podstrony ze wspólnym wzorcem: zbuduj
   pierwszą, powiel ją i podmień treść). Sekcje, które już istnieją (kontakt,
   wezwanie do działania), kopiuj ze strony głównej zamiast budować od nowa.
4b. Witryna one page: każdej sekcji nadaj identyfikator CSS (Zaawansowane → Identyfikator CSS, np.
   oferta, cennik, kontakt), a pozycje menu ustaw jako własne odnośniki do #oferta, #cennik, #kontakt.
5. Tryb responsywny: tablet i telefon — porównaj z projektem, popraw; nic nie może wychodzić poza ekran.
6. Menu: Wygląd → Menu → „Menu główne” ze wszystkich podstron, w kolejności z projektu (przy one page:
   odnośniki do kotwic sekcji). Sprawdź, że każda pozycja menu i każdy przycisk prowadzi tam, gdzie ma.
7. Nagłówek i stopka w Ultimate Addons for Elementor (typ Nagłówek / Stopka, wyświetlaj na całej
   witrynie); w nagłówku menu nawigacji z „Menu główne” — na telefonie zwija się do hamburgera.
   Jeśli w projekcie nagłówek jest przezroczysty i leży na zdjęciu pierwszego ekranu: daj mu
   przezroczyste tło i nasuń pierwszą sekcję pod nagłówek (ujemny margines górny sekcji o wysokości
   nagłówka albo pozycja bezwzględna kontenera nagłówka); sprawdź na podstronach bez zdjęcia u góry.
8. Formularz w WPForms: pusty formularz „Formularz kontaktowy”, pola z projektu; powiadomienie na adres
   e-mail klienta (zapytaj mnie o adres, jeśli go nie znasz), temat „Nowy formularz – imię i nazwisko”,
   e-mail nadawcy w domenie strony. W Elementorze: widżet WPForms, tytuł formularza wyłączony, tło
   przezroczyste, pola z jasnym tłem bez obramowania, przycisk w kolorze akcentu na pełną szerokość.
   Wyślij wiadomość testową ze strony.
9. Publikacja: to adres roboczy, więc publikuj od razu, bez pytania — opublikuj stronę główną, wszystkie podstrony,
   nagłówek i stopkę, a w Wygląd → Dostosuj → Ustawienia strony głównej ustaw statyczną stronę =
   Strona główna. Potem otwórz adres roboczy w oknie prywatnym i sprawdź, że widać stronę z nagłówkiem
   i stopką. (Na domenie klienta, na której działa już inna strona, NIC nie publikuj bez mojej zgody.)
10. Raport: (a) czas pracy, (b) lista sekcji i użyte widżety, (c) co różni się od projektu i dlaczego,
   (d) potwierdzenie z Nawigatora, że nie ma widżetu HTML ani Shortcode,
   (e) lista „Zostało po Twojej stronie”: polityka prywatności do wklejenia z generatora, optymalizacja
   szybkości (LiteSpeed Cache czeka wyłączony), docelowe zdjęcia, dane do sprawdzenia, przenosiny
   na domenę klienta.
