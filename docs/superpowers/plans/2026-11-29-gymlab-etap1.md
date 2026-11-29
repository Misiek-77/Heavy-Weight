# GymLab etap 1 (nazwa i styl): plan

**Goal:** ta sama aplikacja, nowa nazwa i wygląd „C · Przyjazny”, bez zmian układu i danych.
**Architecture:** paleta w `tokens.css`, kształty w `app.css`/`nutrition.css`, czcionka w paczce aplikacji.
**Spec:** `docs/superpowers/specs/2026-11-29-gymlab-design.md` (tam są wartości kolorów).

## Global Constraints
- Bez zmian: `manifest.id`, adres, bazy `trening`/`jadlospis`, format i nazwy plików kopii.
- „Trening” jako sesja ćwiczeń zostaje; zmienia się nazwa aplikacji.
- Cele dotyku ≥ 44 px, kontrast tekstu ≥ 4,5:1, jasny i ciemny tryb, działanie offline.

## Review Focus
- Biały lub niewidoczny tekst na akcencie w trybie ciemnym (przyciski, odhaczone serie).
- Czcionka nie działa offline (brak `woff2` w precache).
- Polskie znaki w czcionce zastępczej (brak `latin-ext`).
- Nakładające się elementy przy 320 px.
- Karta do udostępniania ze starą paletą lub nazwą.

Testy: zmiana jest wizualna; sprawdzają ją `npm test`, `npm run build` i przegląd w przeglądarce.

### Task 1: Czcionka i paleta
**Files:** `package.json`, `src/main.tsx`, `src/styles/tokens.css`, `vite.config.ts`, `index.html`
- [ ] `npm install @fontsource-variable/nunito-sans`; import tylko `latin` i `latin-ext`.
- [ ] Nowe tokeny (jasny/ciemny przez `light-dark`), `--font`, `--radius`; `woff2` w `globPatterns`.
- [ ] `theme-color`, `background_color` na nowe tło. `npm run build`.

### Task 2: Kształty i sztywne kolory
**Files:** `src/styles/app.css`, `src/styles/nutrition.css`, `src/ui/shareCard.ts`
- [ ] Przyciski jako pigułki, karty i arkusze z dużym promieniem.
- [ ] Kolory wpisane na sztywno na nową paletę (tła ilustracji zostają jasne).

### Task 3: Nazwa i ikona
**Files:** `index.html`, `vite.config.ts`, `src/ui/shareCard.ts`, `README.md`, `public/icon-*.png`, `public/apple-touch-icon.png`
- [ ] Nazwa „GymLab”.
- [ ] Ikona (Gemini; pobranie po zgodzie) w trzech rozmiarach.

### Task 4: Sprawdzenie
- [ ] `npm test`, `npm run build`; przegląd ekranów przy 375 i 320 px, jasny i ciemny.
