// Locale-aware date and money formatting in the current page language.
import { currentLang } from './i18n';

export function fmtDate(iso: string | null | undefined, withTime = false): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(
    currentLang(),
    withTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' },
  );
}

export function money(n: number, cur?: string): string {
  try {
    return new Intl.NumberFormat(currentLang(), {
      style: 'currency',
      currency: cur || 'EUR',
      maximumFractionDigits: Number.isInteger(n) ? 0 : 2,
    }).format(n);
  } catch {
    return `${n} ${cur || ''}`.trim();
  }
}
