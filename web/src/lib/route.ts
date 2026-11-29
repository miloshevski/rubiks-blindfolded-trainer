import { useSyncExternalStore } from 'react';
import { t } from '../i18n';
import type { AppMode } from './types';

/** One page per mode, addressed by its slug. */
export const MODE_PATH: Record<AppMode, string> = {
  home: '/',
  tutorial: '/tutorial',
  solve: '/solve',
  drill: '/letter-drill',
  algs: '/algorithms',
  pairs: '/pairs',
  timer: '/timer',
};

/** Tab titles (the server sends the same ones in the HTML for crawlers: bld/seo.py). */
export const PAGE_TITLE: Record<AppMode, string> = {
  home: 'Blindfold Trainer: learn to solve the 3x3 blindfolded',
  tutorial: 'Blindfold tutorial: M2 and Old Pochmann in 10 lessons',
  solve: 'Blindfold solve trainer: memo, solution and 3D replay',
  drill: 'Speffz letter drill for blindfold cubing',
  algs: 'M2 and Old Pochmann algorithm list',
  pairs: 'Blindfold letter pairs: a 576-word dictionary',
  timer: 'Blindfold cube timer with averages',
};

/** The tab title of a page, in the current language. */
export const pageTitle = (mode: AppMode) => t(PAGE_TITLE[mode]);

const MODES = Object.keys(MODE_PATH) as AppMode[];

/** "/" is the home page; unknown paths go there too. */
function modeOf(pathname: string): AppMode {
  const path = pathname.replace(/\/+$/, '') || '/';
  return MODES.find(m => MODE_PATH[m] === path) ?? 'home';
}

const listeners = new Set<() => void>();
const emit = () => listeners.forEach(l => l());

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('popstate', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('popstate', listener);
  };
}

/** The current mode, read from the URL path (no router library needed for four pages). */
export function useMode(): AppMode {
  return useSyncExternalStore(subscribe, () => modeOf(location.pathname), () => 'home');
}

export function navigate(mode: AppMode) {
  if (location.pathname !== MODE_PATH[mode]) history.pushState(null, '', MODE_PATH[mode]);
  emit();
}

/** Makes the address bar match the page that is shown (e.g. "/" → "/solve"). */
export function canonicalizeUrl() {
  const path = MODE_PATH[modeOf(location.pathname)];
  if (location.pathname !== path) history.replaceState(null, '', path + location.search);
}
