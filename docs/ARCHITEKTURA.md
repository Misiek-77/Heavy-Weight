# Architektura

React 19 + TypeScript + Vite, `react-router` (HashRouter, bo GitHub Pages nie przekierowuje ścieżek),
IndexedDB przez `idb`, PWA przez `vite-plugin-pwa`. Bez serwera.

## Układ katalogów

| Katalog         | Zawartość                                             | Zasada                             |
| --------------- | ----------------------------------------------------- | ---------------------------------- |
| `src/domain`    | logika treningu: serie, rekordy, plany, podsumowania  | funkcje czyste, tu są testy        |
| `src/data`      | baza `trening`, kopie, CSV, import                    | jedyne miejsce zapisu treningów    |
| `src/state`     | stan aplikacji, minutnik przerwy, motyw               |                                    |
| `src/screens`   | ekrany treningu                                       |                                    |
| `src/ui`        | wspólne komponenty i formatowanie (także dla diety)   |                                    |
| `src/nutrition` | dieta: `domain`, `data`, `state`, `screens`           | dawniej osobna aplikacja Jadłospis |
| `src/styles`    | `tokens.css` (kolory), `app.css`, `nutrition.css`     |                                    |
| `scripts`       | przygotowanie grafik (opis na początku każdego pliku) |                                    |

| `public` | ikony i ilustracje | |

## Ilustracje

Grafiki ćwiczeń są w `public/exercises` wyłącznie jako WebP (`node scripts/webp.mjs` przerabia PNG/JPG i odświeża
manifest). Większość to rysunki bez tła z arkusza klatek na magencie: `node scripts/import-cutout.mjs <arkusz> <id>`;
lista w `CUTOUT`. Szczegóły w `docs/ILUSTRACJE.md`.
Mapy mięśni to PNG bez tła w zieleni aplikacji (`node scripts/cutout-muscles.mjs`).

## Dane

Dwie bazy IndexedDB na tym samym adresie:

| Baza                   | Magazyny                                                          |
| ---------------------- | ----------------------------------------------------------------- |
| `trening` (wersja 3)   | exercises, plans, workouts, measurements, goals, photos, settings |
| `jadlospis` (wersja 2) | products, entries, weights, water, settings                       |

Nazwa `jadlospis` zostaje, żeby dane z dawnej osobnej aplikacji były widoczne bez przenoszenia.

Zasady, których trzeba pilnować:

- **Zmiana schematu = nowa wersja bazy** i gałąź w `upgrade()`; istniejących danych nie wolno ruszać.
- iOS potrafi zamknąć połączenie aplikacji w tle: każda operacja idzie przez `data/reconnect.ts`.
- Wpis w dzienniku diety ma własną kopię wartości produktu, więc edycja produktu nie zmienia przeszłości.
- Błąd rysowania łapie `ui/ErrorBoundary.tsx`; jego ekran zapisuje kopię prosto z baz, więc nie zależy od stanu aplikacji.
- Komunikat o nieudanym zapisie znika tylko, gdy zamknie go użytkownik.
- Ćwiczeń się nie usuwa (tylko archiwizuje); nowe wbudowane dochodzą przez `seedUpdates()`.
- Gdy bazy diety nie da się otworzyć, trening działa dalej, a dieta nic nie zapisuje.

## Format kopii

| `app` w pliku | Zawartość                                                                               |
| ------------- | --------------------------------------------------------------------------------------- |
| `trening`     | same treningi                                                                           |
| `jadlospis`   | sama dieta (także kopie ze starej aplikacji)                                            |
| `komplet`     | `{ trening: <kopia>, jadlospis: <kopia>, photos: [{ id, date, type, data (base64) }] }` |

Parsery (`data/backup.ts`, `nutrition/data/backup.ts`) sprawdzają każde pole i nigdy nie rzucają wyjątkiem.

## Testy

`npm test` sprawdza logikę i parsery oraz w `src/test/app.screens.test.tsx` klika po ekranach całej aplikacji
(jsdom, IndexedDB w pamięci): każdy główny ekran się otwiera, szybki wpis kcal trafia do posiłku, trening z planu
da się odrzucić. Nowe testy ekranów korzystają z `renderApp` z `src/test/screens.tsx`. Wygląd i tak trzeba obejrzeć
w przeglądarce, także przy szerokości 320 px.

`npm run lint` (oxlint, ustawienia w `.oxlintrc.json`) szuka błędów w kodzie; uruchamia się też przed każdą publikacją.
ESLint nie jest użyty, bo `typescript-eslint` nie obsługuje TypeScript 7.

`npm run format` (Prettier, `.prettierrc.json`) układa kod; `npm run format:check` sprawdza to przed publikacją.

## Znane ograniczenia i dług

- Wyszukiwanie po nazwie w Open Food Facts zależy od ich usługi, która bywa niedostępna dla stron (503, brak CORS).
- Silnik OCR (Tesseract) jest pobierany z jsDelivr w ustalonej wersji, bez sprawdzania sumy kontrolnej.
- Zależności zaktualizowane 1.12.2026: React 19, React Router 7, Vite 8, Vitest 5, vite-plugin-pwa 2. Tesseract 7 (od 2.12.2026): na 9 zdjęciach testowych etykiet czyta tyle samo co wersja 5 (47 z 55 wartości). Przy
  kolejnej zmianie wersji trzeba to sprawdzić ponownie na tych samych zdjęciach. `npm audit` zgłasza kilka uwag tylko w narzędziach deweloperskich.
- Paczka offline ma ok. 16 MB, głównie ilustracje.

`docs/superpowers/` to pierwotny projekt i plan z początku prac; zostawione jako historia, nie opisują stanu obecnego.
