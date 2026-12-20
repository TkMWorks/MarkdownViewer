/** Name of today's daily theme, if the platform's theme script is present. Display only. */
export function dayThemeName(): string | null {
  const t = (window as unknown as { TKM_THEME?: { today?: unknown } }).TKM_THEME?.today;
  const raw = typeof t === 'string' ? t : (t as { name?: string; id?: string } | undefined)?.name ?? (t as { id?: string } | undefined)?.id;
  if (typeof raw !== 'string' || !raw) return null;
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}
