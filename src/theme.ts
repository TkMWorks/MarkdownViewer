export type Mode = 'light' | 'dark';
const KEY = 'mdv-mode';

/** The mode in effect now: the visitor's saved choice, else the OS setting. */
export function currentMode(): Mode {
  const set = document.documentElement.getAttribute('data-mode');
  if (set === 'light' || set === 'dark') return set;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function applyMode(mode: Mode): void {
  document.documentElement.setAttribute('data-mode', mode);
  try {
    localStorage.setItem(KEY, mode);
  } catch {
    /* storage blocked: the choice lasts for this visit only */
  }
}

/** Name of today's daily theme, if the platform's theme script is present. Display only. */
export function dayThemeName(): string | null {
  const t = (window as unknown as { TKM_THEME?: { today?: unknown } }).TKM_THEME?.today;
  const raw = typeof t === 'string' ? t : (t as { name?: string; id?: string } | undefined)?.name ?? (t as { id?: string } | undefined)?.id;
  if (typeof raw !== 'string' || !raw) return null;
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}
