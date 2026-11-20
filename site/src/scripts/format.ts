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

/** A length in seconds as hours and minutes in the page language, e.g. "3 hr 12 min"; '' when unknown. */
export function fmtDuration(sec: number | null | undefined): string {
  if (!sec || !Number.isFinite(sec) || sec <= 0) return '';
  const h = Math.floor(sec / 3600),
    m = Math.floor((sec % 3600) / 60);
  const unit = (v: number, u: 'hour' | 'minute'): string =>
    new Intl.NumberFormat(currentLang(), { style: 'unit', unit: u, unitDisplay: 'short' }).format(v);
  if (!h) return unit(Math.max(m, 1), 'minute');
  return m ? `${unit(h, 'hour')} ${unit(m, 'minute')}` : unit(h, 'hour');
}

/** ISO 8601 duration for <time datetime>, e.g. "PT3H12M40S". */
export const isoDuration = (sec: number): string =>
  `PT${Math.floor(sec / 3600)}H${Math.floor((sec % 3600) / 60)}M${Math.floor(sec % 60)}S`;
