// Translations. The English text itself is the key: write t('Solve') in a component and mk.json
// holds the Macedonian for "Solve". A text without a translation shows in English, so a missing
// entry is never a blank. Placeholders are written {name} and filled from the second argument.
//
// The language is chosen once (saved in the browser, else the browser's own language) and every
// component that calls useT() redraws when it changes.
import { useSyncExternalStore } from 'react';
import { readStored, writeStored } from '../lib/storage';
import mkWords from './mk.json';

export type Lang = 'en' | 'mk';

export const LANGS: readonly { value: Lang; label: string; name: string }[] = [
  { value: 'en', label: 'EN', name: 'English' },
  { value: 'mk', label: 'МК', name: 'Македонски' },
];

const KEY = 'bld.lang';
const WORDS: Record<Lang, Record<string, string>> = { en: {}, mk: mkWords };

function firstLang(): Lang {
  const saved = readStored(KEY);
  if (saved === 'en' || saved === 'mk') return saved;
  const wanted = typeof navigator === 'undefined' ? [] : navigator.languages?.length ? navigator.languages : [navigator.language];
  return wanted.some(l => l?.toLowerCase().startsWith('mk')) ? 'mk' : 'en';
}

let lang: Lang = firstLang();
const listeners = new Set<() => void>();
if (typeof document !== 'undefined') document.documentElement.lang = lang;

export const getLang = () => lang;

export function setLang(next: Lang) {
  if (next === lang) return;
  lang = next;
  writeStored(KEY, next);
  document.documentElement.lang = next;
  listeners.forEach(l => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** The text in the current language, with {name} placeholders replaced by `vars`. */
export function t(text: string, vars?: Record<string, string | number>): string {
  const out = WORDS[lang][text] ?? text;
  return vars ? out.replace(/\{(\w+)\}/g, (whole, name: string) => (name in vars ? String(vars[name]) : whole)) : out;
}

/** `t`, for a component: it redraws when the language changes. */
export function useT() {
  useSyncExternalStore(subscribe, getLang, () => 'en');
  return t;
}

export function useLang() {
  return useSyncExternalStore(subscribe, getLang, () => 'en' as Lang);
}
