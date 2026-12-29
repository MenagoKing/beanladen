# Bean FPS – BEANLADEN

Strzelanka FPS (three.js), postacią gry jest Ziarek. Gałąź `beanladen`: wygląd oryginalnego **BEANLADEN** (lobby z wioską i czołgami o zachodzie słońca,
granatowo-złoty interfejs, logo BEANLADEN, skiny BEANLADEN, oryginalna Strzelnica i mapy Oaza / Magazyn / Baza) z całą techniką z GTASSAULT
(płynność, obrażenia i mechanika broni, Deathmatch, Ekwipunek, serwer). Bez muzyki w lobby. **Zagraj w przeglądarce: https://smolka77.github.io/bean-fps/**

Gra to mała strona [`index.html`](index.html) (ok. 60 KB) i folder `gra/` z kodem, modelami i zdjęciami.
Przy wejściu przez sieć idzie ok. 0,45 MB kodu (skompresowane), bronie ok. 1,4 MB, a mapy, dźwięki i tryby doczytują się w tle.
Pliki w `gra/` mają w nazwie skrót treści, więc przy kolejnych wejściach przeglądarka bierze je z cache.
Wersja w jednym pliku do otwarcia dwuklikiem (bez serwera): `npm run build:offline` w `narzedzia/` → `gra-offline.html`.

## Co jest w środku

- **Lobby:** pole bitwy BEANLADEN (wioska, okopy, czołgi; w panelu admina do wyboru też las i hangar), konto i portfel, stawki, losowanie mapy, skiny, ustawienia (dźwięk, FOV, język).
- **Tryby:**
  - **Strzelnica:** trening solo na placu o zachodzie słońca (oryginalna mapa BEANLADEN, `zrodla/strzelnica-data.js`), cele-Ziarki i tablica ustawień.
  - **Test:** otwarty serwer na mapie Bagno (z wodnosamolotem), bez logowania i stawek: gracze widzą się nawzajem, do tego jedna postać stoi, a druga chodzi w losowe strony. Widok z oczu, pod V zza pleców. Gdy serwer nie odpowiada (albo z `?solo`), mapa działa w pojedynkę.
  - **Z botem:** mecz 1v1 z botem bez stawki, na wybranej albo losowej mapie, do 3, 6 albo 9 wygranych rund, trzy poziomy trudności (`zrodla/bot.js`, drogi po mapie: `zrodla/siatka.js`).
  - **Arena treningowa:** do 20 celów na wybranej mapie, gracz chodzi swobodnie; liczba, odległość, strony, ruch i życie celów oraz statystyki – ustawienia w lobby i w grze pod B (`zrodla/trening.js`).
  - **5v5:** na razie tylko zapowiedź (nieaktywny kafelek).
  - **1v1:** mecz z prawdziwym graczem o stawkę do 6 wygranych rund (serwer meczów), na jednej z piętnastu map.
  - **Deathmatch:** za darmo, stałe lobby do 20 graczy (wchodzisz i wychodzisz kiedy chcesz), widok z oczu (wymaga serwera gry – szczegóły niżej).
- **Mapy:** w rotacji 1v1 jest piętnaście map (Deathmatch gra na wszystkich poza Portem, Kanionem, Wyspą, Lodospadem, Świątynią i Sakurą): trzy oryginalne mapy BEANLADEN – Oaza, Magazyn, Baza (modele GLB, id `OazaBL`, `MagazynBL`, `BazaBL`,
  pliki `zrodla/oazabl-data.js`, `magazynbl-data.js`, `bazabl-data.js`; zwykły build zapisuje ich modele jako `gra/*.glb`) oraz mapy z GTASSAULT:
  Bagno (id `Oaza`), Jachty (id `Magazyn`), Salon (id `Baza`), Igloo (id `Iglo`), Kaskady, Mars oraz nowe Port, Kanion, Wyspa, Lodospad, Świątynia (id `Swiatynia`) i Sakura. Do tego Strzelnica.
  Z dopiskiem `?mapa=Sakura` w adresie (nazwa mapy z kodu) gra od razu wchodzi na tę mapę z botem, bez lobby.
  Sakura to nocna diorama low poly zrobiona pod 1v1: misa ze świecącym źródłem i wielkim drzewem pośrodku, dwie skarpy po bokach, szerokie drogi wyłożone płytami i pojedyncze duże skały do krycia (najwyższe przy brzegach, przy środku niskie); strona A świeci na pomarańczowo, a strona B na różowo. Strona B to
  strona A obrócona o 180°, więc obaj gracze mają identyczną drogę i osłony (`zrodla/sakura-data.js` – kolizje i spawny, `zrodla/sakura-scena.js` – wygląd low poly: płaskie ścianki bez faktur, `zrodla/blask.js` – poświata i barwa obrazu).
  Ruch gracza liczy się po bryłach z `sakura-data.js`, a strzały i widoczność po dokładnym kształcie skał, także na serwerze: `zrodla/sakura-kule.js` tworzy z wyglądu mapy `narzedzia/kule.mjs`
  (robi to `npm run build`), a czyta go `serwer/kule.mjs`. Po każdej zmianie wyglądu Sakury trzeba więc zbudować grę i zrestartować serwer.
  Bagno to przystań na bagnie budowana w kodzie (`zrodla/oaza-data.js` – kolizje i spawny, `zrodla/bagno-scena.js` – wygląd): sklepik z przynętą na palach,
  pomosty, dwa hydroplany, przyczepy kempingowe, dęby z korzeniami, beczki i rozlewisko, którym się brodzi; niebo i światło ustawia `zrodla/klimaty.js`.
  Po zmianie kolizji mapy serwer meczów trzeba zrestartować (czyta `zrodla/*-data.js` przy starcie).
  Salon to wielka hala salonu luksusowych aut w klimacie Vice City: auta sportowe na wystawie, obrotowa platforma, witryna na wieczorną ulicę,
  serwisy na obu końcach (tu startują gracze) i pokoje (szatnia z szafkami, biuro, poczekalnia, gabinet). Hala i kolizje są budowane w kodzie
  w `zrodla/baza-data.js` (serwer czyta tę samą mapę, w kodzie nadal „Baza”), ulica i miasto wokół są w `zrodla/klimaty.js`.
  Port to terminal kontenerowy nad zatoką o zachodzie słońca (`zrodla/port-data.js` – kolizje i spawny, `zrodla/port-scena.js` – wygląd, `zrodla/gladkie.js` – zaokrąglone kształty i malowana tekstura powierzchni, `zrodla/ozdoby.js` – pnącza, liny i sprzęt na kontenerach, `zrodla/nadruki.js` – brud, plakaty i szablonowa czcionka): 32 × 54 m, idealnie symetryczny
  po obrocie o 180°. Trzy drogi: środek pod mostem między barami, boisko z ciężarówką i przejście wzdłuż kontenerów z tunelem; na most i tarasy wchodzi się schodami albo drabiną. Kontenery i ciężarówki stoją przy krawędziach placu, więc środek jest otwarty.
  Kanion to górnicze miasteczko w piaskowcowym wąwozie o zachodzie słońca (`zrodla/kanion-data.js` – kolizje i spawny, `zrodla/kanion-scena.js` – wygląd, `zrodla/skaly.js` – fazowane głazy, bruk, łuki, dachówki i kaktusy): 32 × 54 m, idealnie symetryczny
  po obrocie o 180°. Każdy gracz ma po jednej stronie miasteczko z arkadami, a po drugiej pustynię z głazami; w środku stoi skała z kopalnią (szerokie wejścia, środkiem przelotowa, i szyb z dwiema drabinami), a jej wierzch łączą z tarasami dwa skalne łuki.
  Wyspa to złota wyspa rybaków na turkusowym morzu o zachodzie słońca (`zrodla/wyspa-data.js` – kolizje i spawny, `zrodla/wyspa-scena.js` – wygląd, `zrodla/wyspa-rzeczy.js` – rury, rośliny, latarnie, łodzie i chatki, `zrodla/siatka-swiatla.js` – miękkie światło: zacienienie kątów, odbicie od piasku i blask latarni liczone raz do małej tekstury 3D): 32 × 54 m, idealnie symetryczna
  po obrocie o 180°. W środku stoi otwarta ruina z sześcianów ze źródłem (przejścia z czterech stron, dach 3,2 m z osłonami); każdy gracz ma po jednej stronie klif z wodospadem, grotą i rurą-mostem na dach ruiny, a po drugiej otwartą łąkę z kostkami, po których wskakuje się na dach; skrzynie i kolano rury stoją z boku.
  Lodospad to leśna dolina o różowym zmierzchu, przecięta zamarzniętą rzeką (`zrodla/lodospad-data.js` – kolizje i spawny, `zrodla/lodospad-scena.js` – wygląd, `zrodla/snieg.js` – świerki, głazy ze śniegiem, bale, sople i kry): 32 × 54 m, idealnie symetryczny
  po obrocie o 180°. Rzeka leży metr niżej niż brzegi; środkiem idzie most z bali, a każdy gracz ma po jednej stronie chatę z pomostem, po drugiej śnieżną górę z lodową jaskinią (trzy wejścia i dziura w stropie).
  Świątynia to zatopione ruiny w błękitnej jaskini (`zrodla/swiatynia-data.js` – kolizje i spawny, `zrodla/swiatynia-scena.js` – wygląd): 32 × 54 m, idealnie symetryczna
  po obrocie o 180°. Środkiem prowadzi grobla ze słupami ognia na ołtarz z okrągłą kamienną bramą; każdy gracz ma po jednej stronie wieżę z arkadami, po drugiej skałę z kryształową grotą, a ich wierzchy (3,3 m) łączy zerwany most z kładką. Na górę wchodzi się schodami, drabiną albo po przewróconej kolumnie.
- **Bronie:** AK-47, M4A1-S (z tłumikiem), Glock-18, USP-S (z tłumikiem) – modele liczone w kodzie (`zrodla/weapons/<id>.js`), syntezowane dźwięki;
  oglądanie broni pod klawiszem F. 1v1: drużyna niebieska M4A1-S + USP-S, czerwona AK-47 + Glock-18.

## Deathmatch

Wszystko, co ważne, liczy serwer (`serwer/dm.mjs`): ruch, strzały (szybkostrzelność, amunicja, rozrzut, śruciny, spadek obrażeń),
trafienia w głowę i tułów z kompensacją opóźnienia, zabójstwa, WANTED, kolejną broń za zabójstwo i odrodzenia.

- **Za darmo:** bez wpisowego i nagród, bez sklepu.
- **Stałe lobby:** jedno lobby, cały czas otwarte – wchodzisz od razu do trwającej gry, bez kolejki i bez końca meczu.
  Najwyżej 20 graczy; przy komplecie lobby jest **pełne** (kafelek w lobby gry pokazuje `n/20`, serwer nie wpuszcza 21.).
  Pokój powstaje przy pierwszym graczu (losowa mapa) i znika, gdy wyjdzie ostatni.
- **Broń za zabójstwa:** Glock-18 → USP-S → AK-47 → M4A1-S; awans po 1, potem kolejnych 2 i 3 zabójstwach (pełny magazynek),
  śmierć cofa o jedną broń. Pierwsze miejsce w rankingu (zabójstwa, potem obrażenia) = **WANTED** (czerwona czaszka nad postacią i na minimapie).
- **Śmierć:** ekran WASTED, potem małym drukiem: **Spacja** – odrodzenie, **Esc** – wyjście do lobby.
  Kto zostanie na ekranie śmierci dłużej niż 2 min, wraca do lobby sam (zwalnia miejsce).
- **Panel admina → Deathmatch:** liczby trybu (gracze, czasy, statystyki broni, mapy).
- **Boty testowe:** `node narzedzia/dm-boty.mjs 22 http://127.0.0.1:8787 60` – zakładają konta, wchodzą do lobby (20 wejdzie, 2 dostaną „pełne”),
  grają 60 s i wypisują wynik.
- Dawny sklep po śmierci (broń i pancerz za kasę meczu) jest zachowany w gicie na gałęzi `archiwum/dm-sklep-po-smierci`.

Sterowanie w Deathmatch: jak wyżej, do tego Tab – tabela wyników, G – emotka (machanie / taniec / radość); na ekranie śmierci Spacja – odrodzenie, Esc – lobby.

Sterowanie: WASD ruch (bieg jest domyślny), Shift ciche chodzenie, Spacja skok, C / Ctrl kucanie, kucnięcie w biegu – ślizg (zużywa staminę), LPM strzał, PPM celowanie, R przeładowanie,
F oglądanie broni, 1–4 / kółko zmiana broni, V widok zza pleców (tylko na Test), M dźwięk, Esc pauza.

## Sklep (bronie i skiny za trzymanie SOL)

Otwiera go żółty przycisk obok logo w lobby albo pozycja w menu ☰ (bez konta można oglądać, zakładanie wymaga logowania). Zakładki: Polecane, Bronie, Skiny broni, Postacie, Moje;
klik w kartę = podgląd 3D na cały ekran. Klawisze: strzałki / WSAD wybór, Enter otwórz, Q / E zakładki, Esc wróć. Logika: `zrodla/arsenal.js`, wygląd i teksty: `zrodla/sklep-styl.js`.
Zdjęcia na kartach robią się w grze z modeli 3D, więc nowa broń albo skin sam dostaje kartę (tło karty: `PAL` w `arsenal.js`).

Na start każdy ma pistolet (Glock-18); postacie i dodatki są darmowe.
Pozostałe bronie (USP-S, AK-47, M4A1-S) mają progi: ile SOL gracz musi **mieć** na saldzie w grze. Nic się nie pobiera –
broń odblokowuje samo saldo (domyślnie 0,02 / 0,2 / 0,3 SOL; skiny broni: rzadkie 0,4, legendarne 1 SOL). Stawka zamrożona na czas meczu też się liczy.

- Działa w **1v1** (pistolet + odblokowane bronie zamiast broni drużyn) i w **Deathmatch** (drabinka broni za zabójstwa pomija bronie bez odblokowania).
  Z botem i Strzelnica: wszystkie bronie jak dawniej.
- Pilnuje tego serwer (`serwer/arsenal.mjs`): bronie ustala przy wejściu do meczu, serwer meczu nie przyjmie broni poniżej progu.
- **Panel admina → Ekwipunek:** włączenie, progi broni (0 = broń dla każdego) i „odblokowanie za”: saldo SOL w grze (domyślnie)
  albo token SPL na adresie depozytu gracza (adres mintu, nazwa, sieć, co ile sprawdzać saldo; własny RPC: zmienna `TOKEN_RPC_URL` w `serwer/.env`).

## Bronie: modele i dźwięki

Modele są liczone w kodzie: `zrodla/weapons/<id>.js` (wspólne narzędzia w `_kit.js`), tam też są punkty chwytu, celowania i dłoni.
Strzały syntezuje `weaponSynth` w `zrodla/weaponry.js`. Skrypty w `narzedzia/assety/` przygotowywały poprzedni zestaw broni (modele GLB) i nie są już używane.

Animacje postaci: „Universal Animation Library” (Quaternius, CC0), przeniesione na szkielet Ziarka w `narzedzia/animacje-ziarka.mjs`.

## Struktura

| Ścieżka | Co to jest |
|---|---|
| `index.html` + `gra/` | zbudowana gra: strona i pliki gry (kod podzielony na części, modele `.glb`, zdjęcia map `.jpg`) |
| `zrodla/` | pliki źródłowe gry, osobne moduły (tak jak w artefakcie gry na claude.ai) |
| `narzedzia/build_game.mjs` | skrypt, który składa `zrodla/` w `index.html` + `gra/` (esbuild; `--offline` = jeden plik) |
| `narzedzia/chwyt-dloni.mjs` | liczy ułożenie dłoni i palców na każdej broni (`node chwyt-dloni.mjs [id…]`), zapisuje `zrodla/chwyt-dane.js`; opisy chwytów w `narzedzia/chwyt/chwyty.mjs`. Uruchom po zmianie kształtu broni |
| `narzedzia/assety/odchudz-bronie.mjs` | odchudza gotowe modele broni (tekstury 384–512 px, uproszczone siatki, meshopt) |
| `skins.json` | skiny z kreatora (gra wczytuje je przy starcie; panel admina zapisuje tu zmiany) |
| `kreator-skinow.html` | kreator skinów (otwierany z panelu admina, działa też samodzielnie) |

## Skiny z kreatora

Panel admina (menu ☰ albo Ctrl+Shift+A) ma zakładkę **Skiny**: dodawanie, edycja w kreatorze, usuwanie i kolejność.
„Opublikuj w grze” zapisuje `skins.json` w tym repo przez GitHub API (token z dostępem Contents: zapis), więc zmiany widzą wszyscy po odświeżeniu strony.
Skiny z kreatora nie są wbudowane w `index.html`: gra pobiera je z `skins.json` (obrazki w WebP). Gra otwarta prosto z dysku, bez serwera, pokazuje tylko skiny wbudowane.

## Przebudowanie po zmianach w `zrodla/`

```bash
cd narzedzia
npm install
npm run build            # index.html + gra/
npm run build:offline    # gra-offline.html (wszystko w jednym pliku)
```

Płynność: rozdzielczość renderu dopasowuje się sama (jak w CryptoStrike) – gdy klatki są wolniejsze niż ok. 45 FPS,
gra renderuje mniej pikseli (do 0,55 ekranu), a gdy jest zapas, wraca do pełnej ostrości (do 1,5 piksela na punkt na ekranach Retina). Serwer VPS trzyma pliki gry w pamięci,
kompresuje je raz (brotli/gzip) i nie czyta dysku przy każdym wejściu, więc nowi gracze nie przycinają trwających meczów.

Źródło: artefakt gry na claude.ai, wersja z 13.11.2026 (Strzelnica w kolorystyce lobby: wersja 52). Zawiera zmiany ze wszystkich czatów:
mapy Oaza (poprawki kolizji i okien), Magazyn, Baza i Strzelnica, mecz 1v1, nowe lobby i choreografie oglądania broni.
