// @vitest-environment jsdom
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderApp } from './screens';

describe('screens', () => {
  it.each([
    ['/', /Co dziś robimy/],
    ['/trening', /^Trening$/],
    ['/dieta', /^Dziś$/],
    ['/dieta/postepy', /^Postępy$/],
    ['/dieta/ustawienia', /Cele i ustawienia/],
    ['/postepy', /^Postępy$/],
    ['/ustawienia', /^Ustawienia$/],
    ['/cwiczenia', /^Ćwiczenia$/],
  ])('%s opens without an error', async (hash, title) => {
    renderApp(hash);
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument();
    expect(screen.queryByText(/Coś poszło nie tak/)).not.toBeInTheDocument();
  });

  it('a quick kcal entry lands in the meal with its macros in the meal summary', async () => {
    const user = userEvent.setup();
    renderApp('/dieta/dodaj?posilek=lunch');
    await user.click(await screen.findByRole('button', { name: 'Szybki wpis kcal' }));
    await user.type(screen.getByPlaceholderText('np. Pizza na mieście'), 'Pizza');
    await user.type(screen.getByLabelText('Białko w gramach'), '30');
    await user.type(screen.getByLabelText('Tłuszcz w gramach'), '35');
    await user.type(screen.getByLabelText('Węglowodany w gramach'), '100');
    await user.click(screen.getByRole('button', { name: 'Wpisz 835 kcal z makroskładników' }));
    await user.click(screen.getByRole('button', { name: 'Dodaj do: obiad' }));

    const lunch = (await screen.findByRole('heading', { name: 'Obiad' })).closest('section')!;
    await waitFor(() => expect(within(lunch).getByText('Pizza')).toBeInTheDocument());
    expect(within(lunch).getAllByText('835 kcal').length).toBeGreaterThan(0);
    expect(within(lunch).getByText('B 30 · T 35 · W 100')).toBeInTheDocument();
  });

  it('a workout started from a plan can be thrown away', async () => {
    const user = userEvent.setup();
    renderApp('/trening');
    await user.click(await screen.findByRole('button', { name: /^Push/ }));
    expect(await screen.findByText('Wyciskanie sztangi na ławce poziomej')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Zakończ' }));
    await user.click(await screen.findByRole('button', { name: 'Odrzuć trening' }));
    expect(await screen.findByRole('button', { name: 'Rozpocznij pusty trening' })).toBeInTheDocument();
  });

  it('the interval timer keeps going on other screens and can be stopped from there', async () => {
    const user = userEvent.setup();
    renderApp('/minutnik');
    await user.click(await screen.findByRole('button', { name: 'Tabata' }));
    await user.click(screen.getByRole('button', { name: 'Start' }));
    expect(await screen.findByText('Przygotuj się')).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Wróć' }));
    const bar = await screen.findByRole('timer', { name: 'Minutnik interwałowy' });
    expect(within(bar).getByText(/Start za/)).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('interval-run')!).plan).toEqual({ workSeconds: 20, restSeconds: 10, rounds: 8 });

    await user.click(within(bar).getByRole('button', { name: 'Zakończ' }));
    expect(screen.queryByRole('timer', { name: 'Minutnik interwałowy' })).not.toBeInTheDocument();
    expect(localStorage.getItem('interval-run')).toBeNull();
  });
});
