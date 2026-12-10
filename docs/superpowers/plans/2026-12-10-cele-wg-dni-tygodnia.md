# Cele diety według dni tygodnia — plan wdrożenia

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Nazwane zestawy celów (kcal i makro), z których każdy jest przypisany do dni tygodnia. Każdy ekran diety pokazuje cel na dany dzień.

**Architecture:** Nowy moduł domeny `src/nutrition/domain/goalPlan.ts` zawiera typy, funkcję podającą cel na daną datę, migrację starych ustawień i operacje na zestawach. `repository.loadAll` i import kopii korzystają z tej samej migracji. Ekrany używają `goalsOn(settings, date)` zamiast `settings.goals`.

**Tech Stack:** React 19, TypeScript, Vitest + Testing Library, IndexedDB (idb).

**Spec:** `docs/superpowers/specs/2026-12-10-cele-wg-dni-tygodnia-design.md`

## Global Constraints
- Interfejs po polsku. Tydzień zaczyna się w poniedziałek: `weekPlan[0]` to poniedziałek, `weekPlan[6]` to niedziela.
- Stare ustawienia i kopie z samym `goals` zamieniają się w jeden zestaw „Podstawowy” przypisany do wszystkich 7 dni.
- Zawsze istnieje co najmniej jeden zestaw, a każdy dzień ma dokładnie jeden zestaw.
- Dodatek za trening (`goalsForDay`) liczy się na wierzchu celu z grafiku.

## Review Focus
- Ustawienia zapisane w IndexedDB przed zmianą: `{...DEFAULT_SETTINGS, ...stored}` nie może zastąpić starego `goals` domyślnym zestawem. Test w zadaniu 1.
- Usunięcie zestawu, który ma dni: dni przechodzą do pierwszego z pozostałych zestawów. Test w zadaniu 1.
- Kopia z `weekPlan` wskazującym na nieistniejący zestaw albo o złej długości: naprawiana, bez błędu. Test w zadaniu 1.
- Data o północy i strefa czasowa: dzień tygodnia liczony z lokalnej daty klucza. Test w zadaniu 1 (`2026-12-14` to poniedziałek, `2026-12-20` niedziela).
- Średnie makro w Postępach przy tygodniu z różnymi celami: średnia celów dni z wpisami. Test w zadaniu 2.

---

### Task 1: Domena i dane

**Files:**
- Create: `src/nutrition/domain/goalPlan.ts`, `src/nutrition/domain/goalPlan.test.ts`
- Modify: `src/nutrition/domain/types.ts` (`NutritionSettings`, `DEFAULT_SETTINGS`), `src/nutrition/data/repository.ts:75`, `src/nutrition/data/backup.ts:135-150`, `src/nutrition/data/backup.test.ts`

**Interfaces — Produces:**
- `interface GoalSet { id: string; name: string; goals: Goals }`
- `NutritionSettings` bez `goals`, za to `goalSets: GoalSet[]` i `weekPlan: string[]` (długość 7)
- `weekdayIndex(date: string): number` (0 = poniedziałek)
- `goalsOn(settings: Pick<NutritionSettings,'goalSets'|'weekPlan'>, date: string): Goals`
- `normalizeGoalPlan(raw: unknown): { goalSets: GoalSet[]; weekPlan: string[] }`: przyjmuje surowy obiekt ustawień (nowy format, stary `goals` albo śmieci) i zwraca poprawny plan
- `addGoalSet(plan): plan` (kopiuje wartości pierwszego zestawu, nazwa „Zestaw N”, bez dni), `removeGoalSet(plan, id): plan`, `assignDay(plan, day: number, id: string): plan`

- [ ] Testy: `goalsOn` dla grafiku 2700/2300 (pn, wt, czw, pt → 2700; śr, sob, nd → 2300); migracja `{goals}` → jeden zestaw „Podstawowy” na 7 dni; naprawa złego `weekPlan`; `removeGoalSet` oddaje dni pierwszemu z pozostałych; nie da się usunąć ostatniego zestawu; `addGoalSet` daje „Zestaw 2” bez dni.
- [ ] Uruchom: `npx vitest run src/nutrition/domain/goalPlan.test.ts`. Oczekiwane: FAIL.
- [ ] Zaimplementuj. `repository.loadAll` zwraca `{...DEFAULT_SETTINGS, ...rest, ...normalizeGoalPlan(stored)}` i pomija stare `goals`. Import kopii używa `normalizeGoalPlan(d.settings)`. Test kopii: stary plik z `goals` daje jeden zestaw, nowy plik przechodzi eksport i import bez zmian.
- [ ] Uruchom: `npx vitest run src/nutrition`. Oczekiwane: PASS.

### Task 2: Cel dnia na ekranach

**Files:** `src/nutrition/screens/TodayScreen.tsx:30`, `src/screens/HomeScreen.tsx:123`, `src/nutrition/screens/ProgressScreen.tsx:27-66`, `src/nutrition/domain/week.ts`

- [ ] `goalsForDay(goalsOn(settings, date), bonus, trainingDay)` na ekranie Dziś (data z `?dzien`), na ekranie głównym i w `weekSummary` w Postępach.
- [ ] `weekSummary` zwraca `averageGoals: Goals | null`, czyli średnią celów dni z wpisami. `MacroBars` w Postępach używa tej średniej. Test w `week`: dwa dni z celami 2700 i 2300 dają średnią 2500.

### Task 3: Ekran ustawień

**Files:** `src/nutrition/screens/SettingsScreen.tsx`, `src/nutrition/screens/GoalSetsEditor.tsx` (nowy), `src/styles/app.css`, test w `src/test/data.screens.test.tsx`

- [ ] `GoalSetsEditor({ plan, onChange })`:
  - przy jednym zestawie: 4 pola jak dziś i przycisk „Dodaj zestaw na inne dni”;
  - przy dwóch lub więcej: karty z polem „Nazwa”, 4 polami, linią „Makro daje razem …”, przyciskami dni `chip` z `aria-pressed` (Pn, Wt, Śr, Cz, Pt, So, Nd), dopiskiem „Nieprzypisany do żadnego dnia” i przyciskiem „Usuń zestaw”;
  - etykiety pól z nazwą zestawu, np. „Cel kalorii: Wysoki”.
- [ ] „Wylicz z masy ciała”: jedno pole masy i przycisk „Wylicz makro: {nazwa}” przy każdym zestawie.
- [ ] Wykrywanie zmian i „Zapisz” obejmują `goalSets` i `weekPlan`.
- [ ] Test ekranu: dodaj zestaw, wpisz 2300, przypisz Śr, So i Nd, zapisz. Ekran „Dziś” dla niedzieli pokazuje cel 2300, a dla poniedziałku 2700.

### Task 4: Sprawdzenia
- [ ] `npx prettier --check`, `npx oxlint`, `npx tsc --noEmit`, `npx vitest run`, `npm run build`. Wszystko czyste.
- [ ] Podgląd w przeglądarce w widoku telefonu: ustawienia i ekran Dziś. Commit na `gymlab`.
