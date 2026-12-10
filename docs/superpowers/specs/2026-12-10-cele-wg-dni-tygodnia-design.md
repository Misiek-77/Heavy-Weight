# Cele diety według dni tygodnia (zestawy celów)

## Po co
Użytkownik chce stałego grafiku kalorii i makro według kalendarza, np. 2700 kcal w poniedziałek, wtorek, czwartek
i piątek, a 2300 kcal w środę, sobotę i niedzielę. Cel trzyma się dnia tygodnia, a nie tego, czy był trening.

## Cele
- Kilka nazwanych zestawów celów (kcal, białko, tłuszcz, węglowodany), np. „Wysoki” i „Niski”.
- Każdy dzień tygodnia ma przypisany dokładnie jeden zestaw.
- Ekran „Dziś”, ekran główny, wykres tygodnia i średnie w Postępach pokazują cel danego dnia.

## Poza zakresem
- Cele na konkretne daty (np. święta). Grafik jest tylko tygodniowy.
- Różny cel wody w różne dni. Woda zostaje jedna.

## Czego nie wolno zepsuć
- Przy jednym zestawie ustawienia mają wyglądać i działać prawie jak dziś.
- Istniejące dane i stare kopie zapasowe wczytują się bez utraty celów.

## Rozważone podejścia
- A. Pełne cele dla każdego z 7 dni: 28 pól, a zmiana makro wymaga poprawek w kilku dniach.
- **B. Zestawy przypisane do dni (wybrane):** wpisuje się tylko to, co faktycznie się różni.
- C. Różne tylko kalorie, a różnica idzie w węglowodany: odrzucone, bo użytkownik chce też różnego makro.

## Projekt
- **Dane:**
  - W `NutritionSettings` pole `goals` zastępują dwa nowe pola:
    - `goalSets: { id, name, goals }[]`, co najmniej jeden zestaw;
    - `weekPlan`: 7 identyfikatorów zestawów, od poniedziałku do niedzieli.
  - Ustawienia w starym formacie, z samym `goals`, zamieniają się w jeden zestaw „Podstawowy” przypisany do wszystkich dni. Dotyczy to bazy i importu kopii (samej diety i łącznej).
  - Wpis w `weekPlan` wskazujący na nieistniejący zestaw dostaje pierwszy zestaw.
- **Liczenie:** funkcja `goalsOn(settings, date)` zwraca zestaw przypisany do dnia tygodnia tej daty. Dodatek za trening (`goalsForDay`) dalej działa na jej wyniku, choć teraz jest wyłączony (0). Decyzja projektowa: dodatek zostaje, bo ktoś może chcieć obu mechanizmów naraz.
- **Ekran ustawień, sekcja „Cele na dzień”:**
  - Jeden zestaw: cztery pola jak dziś oraz przycisk „Dodaj zestaw na inne dni”.
  - Dwa lub więcej zestawów:
    - każdy zestaw to karta z nazwą, czterema polami, linią „Makro daje razem …” i przyciskami dni Pn–Nd;
    - dotknięcie dnia w karcie przenosi ten dzień do tego zestawu, więc każdy dzień zawsze ma jeden zestaw;
    - zestaw bez dni ma dopisek „Nieprzypisany do żadnego dnia”;
    - „Usuń zestaw” oddaje jego dni pierwszemu z pozostałych zestawów.
  - Nowy zestaw kopiuje wartości pierwszego i nie ma dni. Domyślna nazwa to „Zestaw 2”, „Zestaw 3” itd.
  - „Wylicz z masy ciała”: jedno pole masy i przycisk przy każdym zestawie, który liczy makro z kcal tego zestawu.
  - Zapis działa jak dziś: jeden przycisk „Zapisz” dla całej sekcji.
- **Postępy:** średnie makro tygodnia porównuje się ze średnią celów z dni tego tygodnia, a nie z jednym celem.

## Zostawione wykonawcy
Dokładny wygląd kart i przycisków dni (mają pasować do istniejących stylów `chip`/`card`) oraz testy: liczenie celu dnia, migracja starych ustawień i kopii, przenoszenie dni i usuwanie zestawu w ustawieniach.
