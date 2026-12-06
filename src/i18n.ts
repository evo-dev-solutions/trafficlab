// English is the default. French is available with ?lang=fr, from the switch, or from the saved choice.
import { DICTS } from './strings';

export type Lang = 'en' | 'fr';

const KEY = 'trafficlab:lang';
let current: Lang = 'en';
const listeners: Array<() => void> = [];

function safeGet(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function detectLang(search = location.search, stored = safeGet()): Lang {
  const q = new URLSearchParams(search).get('lang');
  if (q === 'fr' || q === 'en') return q;
  if (stored === 'fr' || stored === 'en') return stored;
  return 'en';
}

export function setLang(l: Lang): void {
  current = l;
  try {
    localStorage.setItem(KEY, l);
  } catch {
    // storage may be blocked; the choice then lasts for this page only
  }
  document.documentElement.lang = l;
  listeners.forEach((fn) => fn());
}

export function lang(): Lang {
  return current;
}

export function onLang(fn: () => void): void {
  listeners.push(fn);
}

export function t(key: string, vars: Record<string, string | number> = {}): string {
  let s = DICTS[current][key] ?? DICTS.en[key] ?? key;
  for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

/** Translates every element with data-i18n (text) and data-i18n-attr="attr:key;attr:key" (attributes). */
export function applyStatic(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset['i18n'] ?? '');
  });
  root.querySelectorAll<HTMLElement>('[data-i18n-attr]').forEach((el) => {
    for (const pair of (el.dataset['i18nAttr'] ?? '').split(';')) {
      const [attr, key] = pair.split(':');
      if (attr && key) el.setAttribute(attr, t(key));
    }
  });
}
