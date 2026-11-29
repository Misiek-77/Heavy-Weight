# GymLab: nowa nazwa i wygląd aplikacji Trening

Data: 2026-11-29. Status: zaakceptowany; etap 1 wdrożony, etap 2 wdrożony, etap 3 wdrożony. Dodane przy wdrażaniu: po skończonym treningu „Dziś” nie zachęca do kolejnego planu.

## Po co
Aplikacja na telefonie ma być schludna, nowoczesna i przyjazna. Wybrana koncepcja: **C · Przyjazny**
(<https://claude.ai/artifact/3vF6GT1in3aF4aAKD8cqrE>), nazwa **GymLab**.

## Cele i granice
- Cele: nowa nazwa, jeden spójny wygląd na wszystkich ekranach (jasny i ciemny), mniej zakładek, ekran „Dziś”.
- Poza zakresem: nowe funkcje danych, Polar, FormLab, przepisywanie logiki.
- Porażka to: utrata danych, więcej dotknięć przy zapisie serii, nieczytelny tekst, brak działania offline.

## Bez zmian
Adres strony, `manifest.id`, nazwy baz (`trening`, `jadlospis`), format i nazwy plików kopii, nazwa repozytorium.
Słowo „Trening” oznaczające sesję ćwiczeń zostaje; zmienia się tylko nazwa aplikacji.

## Rozważane sposoby
1. **Etapami (wybrane).** Każdy etap osobno publikowany i sprawdzany na telefonie.
2. Wszystko naraz: dłużej do pierwszego efektu, trudniej znaleźć przyczynę problemu.
3. Interfejs od nowa: odrzucone, obecna logika i testy są dobre.

## Etap 1: nazwa i styl
- Nazwa: manifest, `<title>`, `apple-mobile-web-app-title`, opis, karta do udostępniania, README.
- Kolory w `tokens.css`:

| Token | Jasny | Ciemny |
|---|---|---|
| tło | `#f1f6f2` | `#0f1613` |
| karta | `#ffffff` | `#18221d` |
| pole | `#e6eee9` | `#222f28` |
| tekst | `#14211b` | `#eef5f0` |
| tekst drugorzędny | `#55635b` | `#9db0a4` |
| linia | `#dbe6df` | `#2a3a31` |
| akcent / tekst na nim | `#1f6b4a` / `#ffffff` | `#7fd0a6` / `#0d2418` |

  Dieta: kalorie bursztynowe, woda niebieska, każda z jasnym i ciemnym wariantem. Kontrast tekstu co najmniej 4,5:1.
- Czcionka Nunito Sans dołączona do aplikacji (pakiet npm `@fontsource-variable/nunito-sans`, licencja OFL,
  tylko `latin` i `latin-ext`), `woff2` dodane do listy plików offline.
- Kształty: przyciski w formie pigułek, karty z promieniem ok. 24 px, cele dotyku co najmniej 44 px.
- Kolory wpisane na sztywno (`app.css`, `nutrition.css`, `shareCard.ts`, `theme-color`) przechodzą na nową paletę.
- Nowa ikona: biała sztanga na zielonym tle, narysowana jako SVG i zapisana do obecnych trzech plików PNG.

## Etap 2: cztery zakładki i „Dziś”
| Zakładka | Adres | Zawartość |
|---|---|---|
| Dziś | `/` | plan na dziś lub odpoczynek, kalorie, woda (+250 ml), „+ Posiłek”, treningi w tym tygodniu, przypomnienie o kopii, ustawienia |
| Trening | `/trening` | trwający trening albo start (pusty lub z planu), wejścia do Planów, Ćwiczeń i minutnika |
| Dieta | `/dieta` | bez zmian |
| Postępy | `/postepy` | obecne postępy oraz wejście do Historii |

- Pozostałe adresy (`/plany`, `/historia`, `/cwiczenia`, …) nadal działają; dostają przycisk „Wróć”.
- Gdy trwa trening, „Dziś” pokazuje kartę „Wróć do treningu”, a kropka jest na zakładce Trening.
- Miejsca prowadzące dziś do `/` po rozpoczęciu treningu (np. powtórzenie z Historii) prowadzą do `/trening`.
- Gdy baza diety jest niedostępna, „Dziś” pokazuje komunikat zamiast kart diety.
- Cel tygodniowy jest pokazany jako „2 z 3” tylko, gdy użytkownik go ustawił; inaczej sama liczba.

## Etap 3: ekran trwającego treningu
- Serie jako zaokrąglone wiersze: zrobione podświetlone, bieżąca obwiedziona.
- **Ciężar i powtórzenia zostają polami do wpisania** (makieta pokazywała sam tekst), żeby nie dodawać dotknięć.
- Wszystkie ćwiczenia zostają na jednej przewijanej liście (super serie i obecny sposób pracy bez zmian).
- Bieżące ćwiczenie ma dużą ilustrację, pozostałe miniaturę.
- Licznik przerwy jako duża bursztynowa karta z obecnymi przyciskami (−15 s, +15 s, Pomiń).

## Sprawdzenie każdego etapu
`npm test`, `npm run build`, przegląd w przeglądarce przy 375 i 320 px, jasny i ciemny, potem publikacja i próba
na iPhonie. Kolejny etap dopiero po Twoim „działa”.

## Ryzyko na iPhonie
Podpis i ikona na ekranie początkowym mogą zostać stare. Zmiana wymaga usunięcia i ponownego dodania aplikacji,
co **kasuje jej dane**. Najpierw „Eksportuj wszystko” i osobne zapisanie zdjęć sylwetki (nie ma ich w kopii).
Nie jest to konieczne do działania nowego wyglądu.
