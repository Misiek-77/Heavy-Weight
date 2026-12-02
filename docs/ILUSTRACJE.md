# Standard ilustracji ćwiczeń

Kolejność pracy dla każdej partii: **generuj → audyt → poprawki → dopiero potem pobieranie → import → podgląd w
aplikacji → publikacja**. Nic nie jest pobierane przed przejściem audytu i zgodą właściciela.

## Obraz

- Jeden kwadratowy arkusz na ćwiczenie: **cztery klatki w siatce 2×2** (lewa górna = początek ruchu, prawa dolna =
  koniec).
- Styl „kontur”: rysunek techniczny, cienkie ciemne obrysy, płaskie wypełnienia, bez gradientów i cieniowania 3D.
- Postać: gładki jasnoszary manekin z segmentami, bez twarzy i ubrań.
- Sprzęt szary, talerze i hantle bursztynowe, **pracujące mięśnie w jednej zieleni `#2f9e6e`**, wewnątrz obrysu ciała.
- Rzut izometryczny; ta sama kamera we wszystkich klatkach.
- Tło jednolita magenta `#ff00ff`: bez cieni, podłogi, ramek, linii podziału i napisów.

## Polecenie dla Gemini

> Same style as the bench press sheet: crisp technical manual illustration, thin precise dark outlines,
> completely flat fills, no gradients, featureless light grey segmented mannequin, grey equipment, amber weight
> plates. One square image with four animation frames of **{EXERCISE}** in a 2 by 2 grid, isometric view.
> Top left: **{START}**. Top right: one third of the movement. Bottom left: two thirds. Bottom right: **{END}**.
> Identical camera, equipment, figure size and position in all four frames; only the moving limbs and weights
> change. Working muscles (**{MUSCLES}**) in flat green #2f9e6e inside the body outline, nothing else green.
> Background flat solid magenta #ff00ff, no shadows, no floor, no borders, no divider lines, no text.

Opisy pozycji i mięśni: `scripts/illustration-poses.mjs`.

## Audyt (każdy punkt: tak / uwaga / nie)

1. **Ćwiczenie**: to właściwy ruch i sprzęt.
2. **Kolejność klatek**: ruch idzie od początku do końca bez cofania i powtórek.
3. **Technika**: pozycja ciała nie uczy błędu (plecy, łokcie, kolana, chwyt, tor ciężaru).
4. **Stałość**: kamera, nieruchomy sprzęt i stopy w tym samym miejscu we wszystkich klatkach.
5. **Anatomia**: właściwa liczba kończyn, nic nie przenika przez ciało ani sprzęt.
6. **Mięśnie**: zaznaczone właściwe partie, jedna zieleń, nic poza ciałem.
7. **Tło i kadr**: czysta magenta, nic nie jest ucięte, brak napisów.

**Odrzucamy**, gdy „nie” pada w punktach 1, 2, 3, 5 lub 7. Uwagi w 4 i 6 są dopuszczalne, jeśli zostały
nazwane.

## Po pobraniu

`node scripts/import-cutout.mjs <arkusz.jpg> <id-ćwiczenia>` dopasowuje klatki, wycina tło i zapisuje pliki.
Każdy kształt trafia do klatki, w której leży jego środek, więc talerz wystający poza swoją ćwiartkę nie jest ucinany.
Gdy hantle lub ręce wiszą nisko, podaj trzeci argument (np. `0.72`): poniżej tej wysokości nic się nie rusza.
Dodatkowe opcje:

- `--no-copy`: dół klatek nie jest kopiowany z pierwszej (gdy rusza się całe ciało albo rysunki nóg się różnią);
- `--reach=72`: mniejszy zakres przesunięcia, gdy przez dolny pas przechodzi ciężar;
- `--ref=3`: dopasowanie do ostatniej klatki, gdy pierwsza jest narysowana nie na miejscu.

Użyte ustawienia: `overhead-press 0.9 --no-copy`, `deadlift 0.9 --no-copy --reach=120 --ref=3`,
`pull-up 0.9 --no-copy`, `barbell-curl 0.8 --no-copy`, `face-pull 0.8 --no-copy`,
`incline-bench-press`, `close-grip-bench-press`, `db-bench-press` i `cable-fly` `0.75 --no-copy`,
`db-fly 0.72 --no-copy --reach=120`, `dip` i `triceps-pushdown` `0.9 --no-copy`,
`db-shoulder-press` i `arnold-press` `0.7 --no-copy`, `upright-row`, `skull-crusher` i `rope-overhead-extension`
`0.75 --no-copy`, `romanian-deadlift`, `goblet-squat` i `lunge` `0.9 --no-copy`,
`bulgarian-split-squat 0.85 --no-copy`, `ez-bar-curl 0.8 --no-copy`, `barbell-row 0.9 --no-copy`, `ab-wheel` i `kettlebell-swing` `0.9 --no-copy`,
`underhand-barbell-row 0.9 --no-copy`, `cable-curl 0.8 --no-copy`, `farmer-walk 0.6 --no-copy --reach=60`,
kardio `0.9 --no-copy`, `squat 0.85 --no-copy`, `lat-pulldown 0.9 --no-copy`, `db-curl`, `hammer-curl` i `front-raise` `0.8 --no-copy`.
Import sam wycina białe linie i ramki między klatkami oraz rozpoznaje tło także przy białych rogach arkusza.
Tło nie musi być czystą magentą: siła wycinania jest liczona względem koloru w rogach arkusza.
Potem `npm test` i obejrzenie animacji w aplikacji w obu motywach.

## Dziennik audytów

| Data       | Ćwiczenie                    | Wynik                                         | Uwagi                                                                                                                                                             |
| ---------- | ---------------------------- | --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-11-29 | `overhead-press`             | wdrożone lokalnie z uwagami                   | tricepsy zielone dopiero w ostatniej klatce                                                                                                                       |
| 2026-11-29 | `incline-db-press`           | wdrożone lokalnie z uwagami                   | u góry hantle bardziej nad twarzą niż nad klatką                                                                                                                  |
| 2026-11-29 | `lateral-raise`              | wdrożone z uwagami                            | zieleń schodzi z barku na ramię; w trzeciej klatce hantle idą wyżej niż w ostatniej (przeoczone przy pierwszym audycie)                                           |
| 2026-11-29 | `triceps-pushdown`           | **odrzucone** (2 próby)                       | postać obraca się w trzeciej klatce, ostatnia nie prostuje rąk                                                                                                    |
| 2026-11-29 | `deadlift`                   | wdrożone lokalnie z uwagami                   | plecy nie są zaznaczone na zielono, zaznaczone są też przody ud; postać lekko przesunięta w pierwszej klatce; pierwsza klatka po dopasowaniu nadal odrobinę wyżej |
| 2026-11-29 | `barbell-row`                | **odrzucone** (2 próby)                       | sztanga prawie się nie rusza w trzech pierwszych klatkach; po prośbie o poprawkę wrócił ten sam obraz                                                             |
| 2026-11-29 | `pull-up`                    | wdrożone lokalnie z uwagami (druga próba)     | bicepsy słabo zaznaczone; stojak dopasowany, ciało rusza się całe. Pierwsza próba odrzucona: ucięte podstawy stojaka                                              |
| 2026-11-29 | `face-pull`                  | **odrzucone**                                 | w ostatniej klatce lina wchodzi w głowę, tułów się obraca; kolejne próby: błąd Gemini                                                                             |
| 2026-11-29 | `barbell-curl`               | brak obrazu                                   | dwa razy błąd Gemini                                                                                                                                              |
| 2026-11-29 | `face-pull`                  | wdrożone lokalnie (`0.8 --no-copy`)           | nowy czat z pełnym opisem stylu; ruch po kolei, stos ciężarków się unosi                                                                                          |
| 2026-11-29 | `barbell-curl`               | wdrożone lokalnie z uwagami (`0.8 --no-copy`) | między 1. a 2. klatką sztanga podnosi się tylko trochę; w 3. przedramiona nie całkiem poziomo                                                                     |
| 2026-11-29 | `barbell-row`                | **odrzucone** (2 kolejne próby)               | sztanga stoi w klatkach 1–3; poprawka w tym samym czacie: błąd Gemini                                                                                             |
| 2026-11-29 | `triceps-pushdown`           | **odrzucone** (3. próba)                      | postać stoi bokiem do wyciągu, linka idzie ukośnie; 3. i 4. klatka prawie takie same                                                                              |
| 2026-11-29 | `incline-bench-press`        | wdrożone lokalnie                             | czat 436bfd7266e7f56b                                                                                                                                             |
| 2026-11-29 | `close-grip-bench-press`     | wdrożone lokalnie z uwagami                   | ławka w dolnych klatkach pod nieco innym kątem; czat d56d0326a5074a82                                                                                             |
| 2026-11-29 | `db-bench-press`             | wdrożone lokalnie (2. próba)                  | pierwsza: 3. i 4. klatka takie same, ręce niesymetryczne; czat 17e95c4376368783                                                                                   |
| 2026-11-29 | `db-fly`                     | wdrożone lokalnie z uwagami (2. próba)        | tło przyciemnione (196,88,147) zamiast magenty, przy imporcie trzeba kluczować po kolorze tła; ławka bez nóg; czat 02432c8c91bf2268                               |
| 2026-11-29 | `cable-fly`                  | wdrożone lokalnie z uwagami (2. próba)        | wyciągi w 3. klatce nieco mniejsze; pierwsza: w 3. klatce ręce wracają na zewnątrz; czat 8e222d87569809ed                                                         |
| 2026-11-29 | `pec-deck`                   | **odrzucone** (2 próby)                       | pierwsze klatki prawie takie same, maszyna różna w górnym i dolnym rzędzie                                                                                        |
| 2026-11-29 | `chest-press-machine`        | **odrzucone**                                 | 1. i 2. klatka takie same; poprawiona próba: limit obrazów Gemini                                                                                                 |
| 2026-11-29 | `push-up`                    | **odrzucone**                                 | 1. i 2. klatka takie same; poprawiona próba: limit obrazów Gemini                                                                                                 |
| 2026-11-29 | `dip`                        | brak obrazu                                   | limit obrazów Gemini                                                                                                                                              |
| 2026-11-30 | `dip`                        | wdrożone lokalnie z uwagami                   | poręcze w dolnych klatkach narysowane nieco inaczej; czat 2a7460d4bcbad1e5                                                                                        |
| 2026-11-30 | `chest-press-machine`        | **odrzucone** (2 próby)                       | ręce rozkładają się jak w rozpiętkach zamiast wypychać                                                                                                            |
| 2026-11-30 | `push-up`                    | **odrzucone** (2 próby)                       | 1. i 2. klatka prawie takie same                                                                                                                                  |
| 2026-11-30 | `db-shoulder-press`          | wdrożone lokalnie z uwagami                   | mały krok między 1. a 2. klatką; czat c54ecaef62983ba5                                                                                                            |
| 2026-11-30 | `arnold-press`               | wdrożone lokalnie z uwagami                   | w 1. klatce postać odrobinę mniejsza; czat 5baa93791918cf53                                                                                                       |
| 2026-11-30 | `upright-row`                | wdrożone lokalnie                             | czat e44125429f6c1b8c                                                                                                                                             |
| 2026-11-30 | `front-raise`                | **odrzucone** (2 próby)                       | ręce na różnych wysokościach; potem siedem postaci zamiast czterech                                                                                               |
| 2026-11-30 | `rear-delt-fly`              | **odrzucone**                                 | tułów prawie pionowy, ręce niesymetryczne                                                                                                                         |
| 2026-11-30 | `cable-lateral-raise`        | **odrzucone**                                 | w 3. klatce ręka wyżej niż w 4.                                                                                                                                   |
| 2026-11-30 | `reverse-pec-deck`           | **odrzucone**                                 | ręce niesymetryczne, 3. i 4. klatka takie same                                                                                                                    |
| 2026-11-30 | `skull-crusher`              | wdrożone lokalnie z uwagami                   | ramiona nie całkiem pionowe; czat 749a8375b14c55c6                                                                                                                |
| 2026-11-30 | `rope-overhead-extension`    | wdrożone lokalnie z uwagami                   | mały krok między 1. a 2. klatką; czat 049614e09291c992                                                                                                            |
| 2026-11-30 | `triceps-pushdown`           | wdrożone lokalnie (4. próba)                  | widok z boku, kąty łokci w opisie; czat 9f4b0764a611e281                                                                                                          |
| 2026-11-30 | `overhead-triceps-extension` | **odrzucone**                                 | w 4. klatce hantel przed twarzą                                                                                                                                   |
| 2026-11-30 | `triceps-kickback`           | **odrzucone** (2 próby)                       | 1. klatka z ramieniem pionowo w dół, reszta prawie taka sama                                                                                                      |
| 2026-11-30 | `bench-dip`                  | **odrzucone**                                 | klatki 1–3 prawie takie same                                                                                                                                      |
| 2026-11-30 | `romanian-deadlift`          | wdrożone lokalnie z uwagami                   | 3. i 4. klatka bliskie; czat 79aa2de32fd6ebee                                                                                                                     |
| 2026-11-30 | `squat`                      | **odrzucone**                                 | 3. klatka wyżej niż 2.; poprawiona próba: limit Gemini                                                                                                            |
| 2026-11-30 | `lunge`                      | **odrzucone**                                 | 1. klatka już zgięta, 3. i 4. takie same; poprawiona próba: limit Gemini                                                                                          |
| 2026-11-30 | `goblet-squat`               | brak obrazu                                   | limit Gemini                                                                                                                                                      |
| 2026-12-01 | `squat`                      | **odrzucone** (2 próby)                       | 2. i 3. klatka tej samej głębokości                                                                                                                               |
| 2026-12-01 | `lunge`                      | wdrożone lokalnie z uwagami (2. próba)        | mały krok między 2. a 3. klatką; Gemini dał dwie wersje, wybrana B; czat b050afc8dbb5eddc                                                                         |
| 2026-12-01 | `goblet-squat`               | wdrożone lokalnie z uwagami                   | mały krok między 2. a 3. klatką; czat 70d486cfa28a084c                                                                                                            |
| 2026-12-01 | `bulgarian-split-squat`      | wdrożone lokalnie z uwagami                   | mały krok między 2. a 3. klatką; czat bed1e788d9a5cf83                                                                                                            |
| 2026-12-01 | `sumo-deadlift`              | **odrzucone**                                 | zwykły rozstaw stóp, klatki się powtarzają                                                                                                                        |
| 2026-12-01 | `good-morning`               | **odrzucone**                                 | w 3. klatce tułów wraca do pionu                                                                                                                                  |
| 2026-12-01 | `hip-thrust`                 | **odrzucone**                                 | biodra prawie się nie unoszą                                                                                                                                      |
| 2026-12-01 | `front-squat`                | **odrzucone**                                 | sztanga na plecach zamiast z przodu                                                                                                                               |
| 2026-12-01 | `standing-calf-raise`        | **odrzucone**                                 | cztery prawie takie same klatki                                                                                                                                   |
| 2026-12-01 | `leg-extension`              | **odrzucone**                                 | nogi skaczą w górę i w dół                                                                                                                                        |
| 2026-12-01 | `leg-curl`                   | **odrzucone**                                 | 3. klatka niżej niż 2.                                                                                                                                            |
| 2026-12-01 | `leg-press`                  | **odrzucone**                                 | inna maszyna, przyciemnione tło                                                                                                                                   |
| 2026-12-01 | `ez-bar-curl`                | wdrożone lokalnie z uwagami                   | mały krok między 2. a 3. klatką; czat 82e2be6c59c1455b                                                                                                            |
| 2026-12-01 | `barbell-row`                | wdrożone lokalnie z uwagami (3. próba)        | małe kroki w pierwszych klatkach, tułów stoi; czat d3e92cb05c39e5b4                                                                                               |
| 2026-12-01 | `db-curl`                    | **odrzucone**                                 | 1. i 2. klatka prawie takie same, ręce niesymetryczne                                                                                                             |
| 2026-12-01 | `hammer-curl`                | **odrzucone**                                 | siedem postaci zamiast czterech                                                                                                                                   |
| 2026-12-01 | `preacher-curl`              | **odrzucone**                                 | 3. i 4. klatka takie same                                                                                                                                         |
| 2026-12-01 | `db-row`                     | **odrzucone**                                 | 3. klatka niżej niż 2.                                                                                                                                            |
| 2026-12-01 | `lat-pulldown`               | **odrzucone**                                 | w 3. klatce drążek wyżej niż w 2.                                                                                                                                 |
| 2026-12-01 | `chin-up`                    | **odrzucone**                                 | ciało prawie się nie unosi                                                                                                                                        |
| 2026-12-01 | `shrug`                      | **odrzucone**                                 | siedem postaci zamiast czterech                                                                                                                                   |
| 2026-12-01 | `ab-wheel`                   | wdrożone lokalnie z uwagami                   | kółko stoi w miejscu, a kolana cofają się w dolnych klatkach; czat d1c649edf8cf3d83                                                                               |
| 2026-12-01 | `kettlebell-swing`           | wdrożone lokalnie                             | czat fd971c5c2c0f4a04                                                                                                                                             |
| 2026-12-01 | `russian-twist`              | **odrzucone po imporcie**                     | w 3. i 4. klatce nogi i biodra narysowane w innym miejscu, animacja skacze; 1. i 2. klatka bliskie; czat 63a4c8389f98417f                                         |
| 2026-12-01 | `crunch`                     | **odrzucone**                                 | cztery prawie takie same klatki                                                                                                                                   |
| 2026-12-01 | `hanging-leg-raise`          | **odrzucone**                                 | 2. i 3. klatka prawie takie same, nogi nie dochodzą do poziomu                                                                                                    |
| 2026-12-01 | `back-extension`             | **odrzucone**                                 | ławka różna w klatkach; po nim limit Gemini (odnowienie 21:23)                                                                                                    |
| 2026-12-01 | `underhand-barbell-row`      | wdrożone lokalnie z uwagami                   | mały krok między 1. a 2. klatką, w 1. klatce brak zieleni na plecach; czat 407d42341f8e9eb9 (pierwszy obraz)                                                      |
| 2026-12-01 | `farmer-walk`                | wdrożone lokalnie z uwagami                   | cykl kroku w miejscu, w 1. klatce mniej zieleni na tułowiu; czat d87d5ec82603a60e                                                                                 |
| 2026-12-01 | `cable-curl`                 | wdrożone lokalnie z uwagami                   | małe kroki drążka, wyciąg lekko przesuwa się między klatkami; czat f7d06714f8107a02                                                                               |
| 2026-12-01 | `concentration-curl`         | **odrzucone**                                 | 2. i 3. klatka prawie takie same                                                                                                                                  |
| 2026-12-01 | `db-curl`                    | **odrzucone** (3. i 4. próba)                 | ręce niesymetryczne, 1. i 2. klatka takie same                                                                                                                    |
| 2026-12-01 | `incline-db-curl`            | **odrzucone**                                 | 3. klatka niżej niż 2.; pierwsza próba utknęła                                                                                                                    |
| 2026-12-01 | `plank`                      | **odrzucone**                                 | 1. i 2. klatka takie same, w 3. skręcona noga                                                                                                                     |
| 2026-12-01 | `straight-arm-pulldown`      | **odrzucone**                                 | wyciąg inny w każdej klatce                                                                                                                                       |
| 2026-12-01 | `seated-cable-row`           | **odrzucone**                                 | klatki 2–4 prawie takie same                                                                                                                                      |
| 2026-12-01 | `db-pullover`                | **odrzucone** (2 próby)                       | białe linie podziału; potem ławka w innym ujęciu w dolnym rzędzie                                                                                                 |
| 2026-12-01 | `t-bar-row`                  | **odrzucone**                                 | 3. klatka niżej niż 2.                                                                                                                                            |
| 2026-12-01 | `side-plank`                 | **odrzucone**                                 | biodra prawie się nie unoszą                                                                                                                                      |
| 2026-12-01 | `hammer-curl`                | **odrzucone** (3. próba)                      | 2. i 3. klatka takie same                                                                                                                                         |
| 2026-12-01 | `front-raise`                | **odrzucone** (3. próba)                      | klatki 2–4 prawie takie same                                                                                                                                      |
| 2026-12-02 | `cable-hammer-curl`          | **odrzucone**                                 | dodatkowy wyciąg w części klatek                                                                                                                                  |
| 2026-12-02 | `cable-crunch`               | **odrzucone**                                 | białe linie podziału i numery klatek                                                                                                                              |
| 2026-12-02 | `shrug`                      | **odrzucone** (2. próba)                      | cztery prawie takie same klatki, w 3. brak zieleni                                                                                                                |
| 2026-12-02 | `stationary-bike`            | wdrożone lokalnie                             | małe zmiany nóg; czat 9a804836d0b7b2cc                                                                                                                            |
| 2026-12-02 | `rowing-machine`             | wdrożone lokalnie                             | czat f50413f314eada7f                                                                                                                                             |
| 2026-12-02 | `boxing-bag`                 | wdrożone lokalnie z uwagami                   | zieleń różna w klatkach; czat 5cb60a01549e8fcc                                                                                                                    |
| 2026-12-02 | `jump-rope`                  | wdrożone lokalnie                             | czat 21090e29f8dd64c0                                                                                                                                             |
| 2026-12-02 | `shadow-boxing`              | wdrożone lokalnie                             | czat c16594a803785a9e                                                                                                                                             |
| 2026-12-02 | `brisk-walk`                 | wdrożone lokalnie                             | czat dc56143bb1e52b8d                                                                                                                                             |
| 2026-12-02 | `outdoor-cycling`            | wdrożone lokalnie z uwagami                   | małe zmiany nóg; czat f190c3e958e3030c                                                                                                                            |
| 2026-12-02 | `treadmill`                  | wdrożone lokalnie (2. próba)                  | pierwsza: dolny rząd odbity lustrzanie; czat 6721ac859c6a5e01                                                                                                     |
| 2026-12-02 | `running`                    | wdrożone lokalnie (2. próba)                  | pierwsza: białe linie; czat 4ed2d6f749bc6306                                                                                                                      |
| 2026-12-02 | `stair-climber`              | wdrożone lokalnie (2. próba)                  | pierwsza: postać obracała się; czat 1e8a166ab8ba44c9                                                                                                              |
| 2026-12-02 | `swimming`                   | wdrożone lokalnie z uwagami (2. próba)        | 1.=3. i 2.=4. klatka (cykl); czat 6f5bb5c5b3e13124                                                                                                                |
| 2026-12-02 | `elliptical`                 | wdrożone lokalnie (3. próba)                  | wcześniej lustro i inna maszyna; czat 1799ae17ad6d6f8a                                                                                                            |
| 2026-12-02 | `squat`                      | wdrożone lokalnie z uwagami (3. próba)        | białe linie między klatkami, usuwane przy imporcie; w 3. klatce głowa odrobinę wyżej niż w 2.; czat 330b3edb6c4b922b                                              |
| 2026-12-02 | `db-curl`                    | wdrożone lokalnie z uwagami (5. próba)        | uginana jedna ręka; czat 4d38bf84b5798bd7                                                                                                                         |
| 2026-12-02 | `lat-pulldown`               | wdrożone lokalnie (2. próba)                  | czat 6be26abe45cd798f                                                                                                                                             |
| 2026-12-02 | `hammer-curl`                | wdrożone lokalnie z uwagami (4. próba)        | uginana jedna ręka; czat f54fd9201ab06844                                                                                                                         |
| 2026-12-02 | `front-raise`                | wdrożone lokalnie z uwagami (4. próba)        | unoszona jedna ręka; czat 7a7d20f591f5c08f                                                                                                                        |
| 2026-12-02 | `push-up`                    | **odrzucone** (3. próba)                      | numery klatek, dziwne ręce                                                                                                                                        |
| 2026-12-02 | `leg-extension`              | **odrzucone** (2. próba)                      | białe ramki, 2. klatka bardziej wyprostowana niż 3.                                                                                                               |
| 2026-12-02 | `hip-thrust`                 | **odrzucone** (2. próba)                      | biodra prawie się nie unoszą                                                                                                                                      |
| 2026-12-02 | `chin-up`                    | **odrzucone** (2. próba)                      | ciało prawie stoi                                                                                                                                                 |
| 2026-12-02 | `preacher-curl`              | **odrzucone** (2. próba)                      | w 3. klatce brak sztangi                                                                                                                                          |
| 2026-12-02 | `db-row`                     | **odrzucone** (2. próba)                      | 3. klatka niżej niż 2.                                                                                                                                            |
| 2026-12-02 | `triceps-kickback`           | **odrzucone** (3. próba)                      | napis „60°”, zła kolejność                                                                                                                                        |
| 2026-12-02 | `close-grip-pulldown`        | wdrożone lokalnie                             | 3. i 4. klatka podobne                                                                                                                                            |
| 2026-12-02 | `hack-squat`                 | wdrożone lokalnie                             | 3. i 4. klatka podobne                                                                                                                                            |
| 2026-12-02 | `machine-row`                | **odrzucone**                                 | inna maszyna w każdej klatce, 4. od tyłu                                                                                                                          |
| 2026-12-02 | `seated-calf-raise`          | **odrzucone**                                 | klatki prawie identyczne                                                                                                                                          |
| 2026-12-02 | `incline-db-curl`            | **odrzucone**                                 | w 4. klatce dwa hantle, 2. ≈ 3.                                                                                                                                   |
| 2026-12-02 | `cable-lateral-raise`        | **odrzucone** (2 próby)                       | zła kolejność, potem lina odczepiona                                                                                                                              |
| 2026-12-02 | `rear-delt-fly`              | **odrzucone**                                 | tułów wyprostowany zamiast pochylonego                                                                                                                            |
| 2026-12-02 | `leg-curl`                   | **odrzucone** (2 próby)                       | brudne tło, potem 4. klatka niżej niż 3.                                                                                                                          |
| 2026-12-02 | `seated-cable-row`           | **odrzucone**                                 | klatki prawie identyczne                                                                                                                                          |

Gemini: drugi obraz w tym samym czacie zwykle kończy się błędem, a długi czat odmawia całkiem. Każde ćwiczenie
generujemy w nowym czacie z pełnym opisem stylu (manekin gładki, głowa jak jajko, stawy tylko jako cienkie linie,
bez drewna i kulek w stawach; szary `#d5d7d9`, talerze `#e8a33a`). Ruch rąk opisujemy kątami w każdej klatce
(np. „łokcie zgięte 45°, 90°…”) i dopisujemy, że obie ręce ruszają się lustrzanie; opisy „jedna trzecia drogi”
kończą się dwiema takimi samymi klatkami. Pomaga dopisać „faces RIGHT in every frame, never mirrored” i „the very same machine in all four frames”, a przy ruchu rąk widok z boku, w którym obie ręce nakładają się na siebie. Gemini zapamiętuje niewysłany tekst w polu i dokleja go do następnej prośby, więc przed wpisaniem trzeba pole wyczyścić. Konto ma dzienny limit obrazów (po ok. 15 skończył się 29.11).
