import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { createIdbRepository } from './data/idbRepository';
import { createNutritionRepository } from './nutrition/data/repository';
import { NutritionProvider } from './nutrition/state/NutritionProvider';
import { IntervalTimerProvider } from './state/intervalTimer';
import { RestTimerProvider } from './state/restTimer';
import { StoreProvider } from './state/store';
import { syncThemeAcrossTabs } from './state/theme';
import { ErrorBoundary } from './ui/ErrorBoundary';
import './styles/tokens.css';
import './styles/app.css';
import './styles/nutrition.css';

syncThemeAcrossTabs();

const repository = createIdbRepository();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <StoreProvider repository={repository}>
        <NutritionProvider repository={createNutritionRepository()}>
          <RestTimerProvider>
            <IntervalTimerProvider>
              <App />
            </IntervalTimerProvider>
          </RestTimerProvider>
        </NutritionProvider>
      </StoreProvider>
    </ErrorBoundary>
  </StrictMode>,
);
