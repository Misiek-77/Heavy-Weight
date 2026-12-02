import { lazy, Suspense, type CSSProperties, type ReactNode } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ExerciseDetail, ExercisesScreen } from './screens/Exercises';
import { HistoryScreen, WorkoutDetail } from './screens/History';
import { HomeScreen } from './screens/HomeScreen';
import { TrainingScreen } from './screens/TrainingScreen';
import { NUTRITION_ROUTES } from './nutrition/routes';
import { useIntervalTimer } from './state/intervalTimer';
import { useResting } from './state/restTimer';
import { useStore } from './state/store';
import { useNutrition } from './nutrition/state/nutritionContext';
import { IntervalBar, RestBar, TabBar } from './ui/Chrome';
import { ErrorBoundary } from './ui/ErrorBoundary';
import { Icon } from './ui/Icon';
import { UpdateBanner } from './ui/UpdateBanner';

// Screens not needed to log a workout load on first visit, so the app starts faster. The service worker
// precaches their files, so they still open offline.
const PlansScreen = lazy(() => import('./screens/Plans').then((m) => ({ default: m.PlansScreen })));
const PlanEditor = lazy(() => import('./screens/Plans').then((m) => ({ default: m.PlanEditor })));
const ProgressScreen = lazy(() => import('./screens/Progress').then((m) => ({ default: m.ProgressScreen })));
const RecordsScreen = lazy(() => import('./screens/ProgressDetails').then((m) => ({ default: m.RecordsScreen })));
const CompareScreen = lazy(() => import('./screens/ProgressDetails').then((m) => ({ default: m.CompareScreen })));
const PhotosScreen = lazy(() => import('./screens/ProgressDetails').then((m) => ({ default: m.PhotosScreen })));
const SummaryScreen = lazy(() => import('./screens/Summary').then((m) => ({ default: m.SummaryScreen })));
const IntervalTimerScreen = lazy(() => import('./screens/IntervalTimer').then((m) => ({ default: m.IntervalTimerScreen })));
const SettingsScreen = lazy(() => import('./screens/Settings').then((m) => ({ default: m.SettingsScreen })));

/** A screen that fails to draw leaves the tab bar working; going elsewhere tries again. */
function ScreenGuard({ children }: { children: ReactNode }) {
  return <ErrorBoundary key={useLocation().pathname}>{children}</ErrorBoundary>;
}

export function App() {
  const training = useStore();
  const diet = useNutrition();
  const error = training.error ?? diet.error;
  const dismissError = () => {
    training.dismissError();
    diet.dismissError();
  };
  const resting = useResting();
  const intervals = useIntervalTimer().run !== null;
  // Leaves room at the bottom of the page for the rest and interval bars while they are showing.
  const style = { '--rest-space': resting ? '100px' : '0px', '--interval-space': intervals ? '100px' : '0px' } as CSSProperties;

  return (
    <HashRouter>
      <div className="app" style={style}>
        {error && (
          <div className="banner" role="alert">
            <span style={{ flex: 1 }}>{error}</span>
            <button type="button" className="icon-btn" aria-label="Zamknij komunikat" onClick={dismissError}>
              <Icon name="close" />
            </button>
          </div>
        )}
        <UpdateBanner />
        <ScreenGuard>
          <Suspense fallback={<main className="screen" aria-busy="true" />}>
            <Routes>
              <Route path="/" element={<HomeScreen />} />
              <Route path="/trening" element={<TrainingScreen />} />
              <Route path="/plany" element={<PlansScreen />} />
              <Route path="/plany/:id" element={<PlanEditor />} />
              <Route path="/historia" element={<HistoryScreen />} />
              <Route path="/historia/:id" element={<WorkoutDetail />} />
              <Route path="/postepy" element={<ProgressScreen />} />
              <Route path="/postepy/podsumowanie" element={<SummaryScreen />} />
              <Route path="/postepy/rekordy" element={<RecordsScreen />} />
              <Route path="/postepy/porownanie" element={<CompareScreen />} />
              <Route path="/postepy/zdjecia" element={<PhotosScreen />} />
              <Route path="/cwiczenia" element={<ExercisesScreen />} />
              <Route path="/cwiczenia/:id" element={<ExerciseDetail />} />
              <Route path="/ustawienia" element={<SettingsScreen />} />
              <Route path="/minutnik" element={<IntervalTimerScreen />} />
              {NUTRITION_ROUTES.map((r) => (
                <Route key={r.path} path={r.path} element={r.element} />
              ))}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </ScreenGuard>
        <IntervalBar />
        <RestBar />
        <TabBar />
      </div>
    </HashRouter>
  );
}
