// Japanese first, English second. The language is one module-level value:
// the app root is keyed by it, so switching remounts every page and all text
// (including text built in lib/ and data/) is read again in the new language.
import { useSyncExternalStore } from 'react';

export type Lang = 'ja' | 'en';

import type { T } from './lib/text';

// A piece of text in both languages (kept in lib/text.ts so the Worker can use the type too).
export type { T };

export const L = (en: string, ja: string): T => ({ en, ja });

const KEY = 'ntlc.lang';

function detect(): Lang {
  try {
    const q = new URLSearchParams(window.location.search).get('lang');
    if (q === 'en' || q === 'ja') return q;
  } catch {
    /* no address (srcdoc preview) */
  }
  try {
    const saved = window.localStorage.getItem(KEY);
    if (saved === 'en' || saved === 'ja') return saved;
  } catch {
    /* storage blocked */
  }
  return 'ja';
}

let current: Lang = typeof window === 'undefined' ? 'ja' : detect();
const listeners = new Set<() => void>();

export const getLang = (): Lang => current;
export const isJa = (): boolean => current === 'ja';

export function setLang(next: Lang) {
  if (next === current) return;
  current = next;
  try {
    window.localStorage.setItem(KEY, next);
  } catch {
    /* storage blocked: the choice lasts until the page closes */
  }
  applyDocumentLang();
  listeners.forEach((f) => f());
}

export function applyDocumentLang() {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = current;
  document.title = current === 'ja' ? '中村留 ラーニングセンター' : 'Nakamura-Tome Learning Center';
}

export function useLang(): Lang {
  return useSyncExternalStore(
    (f) => {
      listeners.add(f);
      return () => listeners.delete(f);
    },
    () => current,
    () => current,
  );
}

/** Pick the current language's version of a bilingual value. Plain strings (model names, codes) pass through. */
export function tr(x: T | string): string;
export function tr(x: T | string | undefined): string | undefined;
export function tr(x: T | string | undefined): string | undefined {
  if (x === undefined || typeof x === 'string') return x;
  return x[current];
}

/** Inline text in both languages: t('Lineup', '機種一覧'). Works for JSX too. */
export function t<V>(en: V, ja: V): V {
  return current === 'ja' ? ja : en;
}

/** Join a list the way each language does: "A, B and C" / "A、B、C". */
export function joinList(items: string[]): string {
  return items.join(current === 'ja' ? '、' : ', ');
}
