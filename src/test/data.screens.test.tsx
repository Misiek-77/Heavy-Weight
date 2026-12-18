// @vitest-environment jsdom
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { createIdbRepository } from '../data/idbRepository';
import { SEED_EXERCISES } from '../domain/seed';
import type { Workout } from '../domain/types';
import { renderApp } from './screens';

/** Closes the app and opens it again on the same phone: everything shown must come from what was saved. */
function reopen(hash: string) {
  cleanup();
  renderApp(hash);
}

describe('saved data', () => {
  it('goal sets give each weekday its own goal, and stay after the app is opened again', async () => {
    const user = userEvent.setup();
    renderApp('/dieta/ustawienia');
    const kcal = await screen.findByLabelText('Cel kalorii');
    await user.clear(kcal);
    await user.type(kcal, '2700');
    await user.click(screen.getByRole('button', { name: 'Dodaj zestaw na inne dni' }));
    const low = screen.getByLabelText('Cel kalorii: Zestaw 2');
    await user.clear(low);
    await user.type(low, '2300');
    expect(screen.getByText(/Nieprzypisany do żadnego dnia/)).toBeInTheDocument();
    for (const day of ['środa', 'sobota', 'niedziela']) await user.click(screen.getByRole('button', { name: `${day}: Zestaw 2` }));
    expect(screen.getByRole('button', { name: 'niedziela: Zestaw 2' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'niedziela: Podstawowy' })).toHaveAttribute('aria-pressed', 'false');
    await user.click(screen.getByRole('button', { name: 'Zapisz cele' }));
    await screen.findByRole('button', { name: 'Cele zapisane' });

    reopen('/dieta?dzien=2026-12-20');
    expect(await screen.findByRole('img', { name: 'Zjedzone 0 z 2300 kcal' })).toBeInTheDocument();
    expect(screen.getByText('Cele: Zestaw 2')).toBeInTheDocument();
    reopen('/dieta?dzien=2026-12-14');
    expect(await screen.findByRole('img', { name: 'Zjedzone 0 z 2700 kcal' })).toBeInTheDocument();
    expect(screen.getByText('Cele: Podstawowy')).toBeInTheDocument();
    reopen('/dieta?dzien=2026-12-16');
    expect(await screen.findByRole('img', { name: 'Zjedzone 0 z 2300 kcal' })).toBeInTheDocument();

    reopen('/dieta/ustawienia');
    const removers = await screen.findAllByRole('button', { name: 'Usuń zestaw' });
    expect(removers).toHaveLength(2);
    await user.click(removers[1]);
    expect(screen.getByLabelText('Cel kalorii')).toHaveValue('2700');
    expect(screen.queryByRole('button', { name: 'Usuń zestaw' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Zapisz cele' }));
    await screen.findByRole('button', { name: 'Cele zapisane' });
    reopen('/dieta?dzien=2026-12-20');
    expect(await screen.findByRole('img', { name: 'Zjedzone 0 z 2700 kcal' })).toBeInTheDocument();
    expect(screen.queryByText(/^Cele: /)).not.toBeInTheDocument();
  });

  it('a diet entry is still there after the app is opened again', async () => {
    const user = userEvent.setup();
    renderApp('/dieta/dodaj?posilek=lunch');
    await user.click(await screen.findByRole('button', { name: 'Szybki wpis kcal' }));
    await user.type(screen.getByPlaceholderText('np. Pizza na mieście'), 'Pizza');
    await user.type(screen.getByLabelText('Białko w gramach'), '30');
    await user.type(screen.getByLabelText('Tłuszcz w gramach'), '35');
    await user.type(screen.getByLabelText('Węglowodany w gramach'), '100');
    await user.click(screen.getByRole('button', { name: 'Wpisz 835 kcal z makroskładników' }));
    await user.click(screen.getByRole('button', { name: 'Dodaj do: obiad' }));
    await screen.findByText('Pizza');

    reopen('/dieta');
    const lunch = (await screen.findByRole('heading', { name: 'Obiad' })).closest('section')!;
    await waitFor(() => expect(within(lunch).getByText('Pizza')).toBeInTheDocument());
  });

  it('a workout in progress is still there after the app is opened again', async () => {
    const user = userEvent.setup();
    renderApp('/trening');
    await user.click(await screen.findByRole('button', { name: /^Push/ }));
    expect(await screen.findByText('Wyciskanie sztangi na ławce poziomej')).toBeInTheDocument();

    reopen('/trening');
    expect(await screen.findByText('Wyciskanie sztangi na ławce poziomej')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Rozpocznij pusty trening' })).not.toBeInTheDocument();
  });

  it('a long history is shown in parts, newest first, with every month counted in full', async () => {
    const user = userEvent.setup();
    const repository = createIdbRepository();
    // A phone that has been used: without exercises the app would take the database for a fresh install.
    for (const exercise of SEED_EXERCISES) await repository.putExercise(exercise);
    // 35 workouts, one a day back from 8 December: 8 in December, 27 in November.
    for (let i = 0; i < 35; i++) {
      const day = new Date(Date.UTC(2026, 11, 8 - i, 10));
      const workout: Workout = {
        id: `w${i}`,
        name: `Trening ${i + 1}`,
        startedAt: day.toISOString(),
        finishedAt: new Date(day.getTime() + 3_600_000).toISOString(),
        entries: [{ exerciseId: 'seed-squat', sets: [{ weight: 100, reps: 5, done: true }] }],
        updatedAt: day.toISOString(),
      };
      await repository.putWorkout(workout);
    }
    renderApp('/historia');

    expect(await screen.findByText('Trening 1')).toBeInTheDocument();
    expect(screen.getByText('Trening 30')).toBeInTheDocument();
    expect(screen.queryByText('Trening 31')).not.toBeInTheDocument();
    // November is cut by the page, but still says how many workouts it had.
    expect(screen.getByRole('heading', { name: /listopad 2026 · 27 treningów/ })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Pokaż starsze (5)' }));
    expect(screen.getByText('Trening 35')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Pokaż starsze/ })).not.toBeInTheDocument();
  });

  it('a backup whose share sheet iOS refused after the slow preparation is shared with one more tap', async () => {
    const user = userEvent.setup();
    // The first sheet is refused (the tap was too long ago), the second one opens.
    const share = vi.fn().mockRejectedValueOnce(new DOMException('no tap', 'NotAllowedError')).mockResolvedValueOnce(undefined);
    vi.stubGlobal('navigator', { ...navigator, canShare: () => true, share });
    try {
      renderApp('/ustawienia');
      await user.click(await screen.findByRole('button', { name: 'Eksportuj wszystko' }));
      await user.click(await screen.findByRole('button', { name: 'Udostępnij kopię' }));
      expect(await screen.findByText('Kopia zapasowa została zapisana.')).toBeInTheDocument();
      expect(share).toHaveBeenCalledTimes(2);
      expect(screen.queryByRole('button', { name: 'Udostępnij kopię' })).not.toBeInTheDocument();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
