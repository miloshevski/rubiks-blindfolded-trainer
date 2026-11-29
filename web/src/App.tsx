import { lazy, Suspense, useEffect, type ComponentType } from 'react';
import { Header } from './components/header/Header';
import { useT } from './i18n';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { trackPage } from './lib/analytics';
import { canonicalizeUrl, pageTitle, useMode } from './lib/route';
import type { AppMode } from './lib/types';

// Each page is its own chunk, loaded the first time it is visited (the Pairs dictionary alone
// is 576 words).
const PAGES: Record<AppMode, ComponentType> = {
  home: lazy(() => import('./pages/HomePage')),
  tutorial: lazy(() => import('./pages/TutorialPage')),
  solve: lazy(() => import('./pages/SolvePage')),
  drill: lazy(() => import('./pages/DrillPage')),
  algs: lazy(() => import('./pages/AlgorithmsPage')),
  pairs: lazy(() => import('./pages/PairsPage')),
  timer: lazy(() => import('./pages/TimerPage')),
};

// While a page loads, keep the header so the page switch does not flash away.
function Loading() {
  const t = useT();
  return (
    <>
      <Header />
      <p className="m-0 px-5 py-4 text-[12.5px] text-ink-3">{t('Loading…')}</p>
    </>
  );
}

export function App() {
  useT();                    // the page titles follow the language
  const mode = useMode();
  const Page = PAGES[mode];
  useEffect(canonicalizeUrl, []);
  useEffect(() => { trackPage(location.pathname); }, [mode]);
  const title = pageTitle(mode);
  useEffect(() => { document.title = title; }, [title]);
  return (
    <>
      {/* every page needs one h1; Home and Tutorial show their own */}
      {mode === 'home' || mode === 'tutorial' ? null : <h1 className="sr-only">{title}</h1>}
      <ErrorBoundary key={mode}>
        <Suspense fallback={<Loading />}>
          <Page />
        </Suspense>
      </ErrorBoundary>
    </>
  );
}
