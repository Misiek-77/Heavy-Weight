# GymLab

Dziennik treningu siłowego i diety jako aplikacja w przeglądarce (PWA). Działa offline, a **wszystkie dane zostają
na urządzeniu**: nie ma konta ani serwera.

Adres: <https://misiek-77.github.io/Heavy-Weight/>

## Co potrafi

Cztery zakładki: **Dziś** (plan na dziś, kalorie, woda, tydzień, ustawienia), **Trening** (start, plany, ćwiczenia,
minutnik), **Dieta** i **Postępy** (także historia).

**Trening**
- Plany (gotowe szablony, kreator, rozkład tygodnia, notatka z progresją), trening z podpowiedziami ciężaru.
- Rodzaje serii (rozgrzewkowa, do upadku, drop set, super seria), RIR, przerwy z sygnałem, minutnik interwałowy.
- Historia, rekordy, wykresy postępu, cele, pomiary ciała, zdjęcia sylwetki, podsumowania okresów.
- Ilustracje, animacje i mapy mięśni ćwiczeń; kalkulator talerzy.

**Dieta** (zakładka Dieta)
- Dziennik posiłków z celami kalorii i makro, woda, błonnik, cukry i sól.
- Produkty: kod kreskowy (Open Food Facts), odczyt etykiety ze zdjęcia, baza podstawowa, własne dania.
- Podsumowanie tygodnia, trend wagi.

**Kopie i eksport**
- Ustawienia → „Eksportuj wszystko” zapisuje treningi i dietę w jednym pliku; „Importuj” przywraca oba.
- Historia treningów i dziennik diety jako CSV, import historii ze Strong i Hevy.
- Zdjęcia sylwetki wchodzą tylko do „Eksportuj wszystko”, nie do kopii samych treningów.

## Instalacja na iPhonie

1. Otwórz adres w **Safari**.
2. „Udostępnij” → „Do ekranu początkowego”.
3. Uruchamiaj z ikony. Po pierwszym otwarciu działa bez internetu.

Aplikacja z ekranu początkowego ma własne dane, oddzielne od Safari. Dane z innego miejsca przeniesiesz kopią
zapasową. Koniec przerwy sygnalizuje dźwięk (bez wibracji) i nie gra przy zablokowanym ekranie.

## Praca nad kodem

Wymagany Node.js 24.

```bash
npm ci
npm run dev        # http://localhost:5173
npm test           # testy
npm run build      # sprawdzenie typów i gotowa aplikacja w dist/
```

Push na `master` uruchamia testy i publikuje aplikację na GitHub Pages
(`.github/workflows/deploy.yml`; w repozytorium: Settings → Pages → Source: „GitHub Actions”).

Budowa kodu, dane i znane ograniczenia: [docs/ARCHITEKTURA.md](docs/ARCHITEKTURA.md).

## Prywatność

Na zewnątrz wychodzi tylko to, o co sam poprosisz w diecie:
- skan kodu wysyła **numer kodu** do Open Food Facts, a wyszukiwanie po nazwie **wpisane słowa**,
- pierwszy odczyt etykiety pobiera silnik OCR z jsDelivr; samo zdjęcie nie opuszcza telefonu.
