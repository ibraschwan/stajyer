// localStorage / sessionStorage throw (SecurityError) when a browser blocks site data, e.g. Firefox
// with "block all cookies". Touching them unguarded took the whole page down; these never throw.
type Kind = 'local' | 'session';
const area = (k: Kind): Storage | null => {
  try {
    return k === 'local' ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
};
export const readStore = (k: Kind, key: string): string | null => {
  try {
    return area(k)?.getItem(key) ?? null;
  } catch {
    return null;
  }
};
export const writeStore = (k: Kind, key: string, value: string) => {
  try {
    area(k)?.setItem(key, value);
  } catch {
    /* not saved: fine, it's only a preference */
  }
};
