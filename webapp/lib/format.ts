import type { Item } from './kinds';

/** 1億2,345万円 のように読みやすくする */
export function yen(v: number): string {
  if (!Number.isFinite(v)) return '―';
  const sign = v < 0 ? '−' : '';
  const n = Math.round(Math.abs(v));
  if (n < 1e4) return `${sign}${n.toLocaleString()}円`;
  if (n < 1e8) {
    const man = n / 1e4;
    return Number.isInteger(man) || man >= 1000 ? `${sign}${Math.round(man).toLocaleString()}万円` : `${sign}${n.toLocaleString()}円`;
  }
  return `${sign}${(n / 1e8).toLocaleString(undefined, { maximumFractionDigits: 2 })}億円`;
}
export const count = (v: number, digits = 0) => v.toLocaleString(undefined, { maximumFractionDigits: digits });

const pad = (n: number) => String(n).padStart(2, '0');
export const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => isoDay(new Date());
export function daysFromNow(n: number) { const d = new Date(); d.setDate(d.getDate() + n); return isoDay(d); }
export function day(s: string) {
  if (!s) return '';
  const [y, m, d] = s.split('-').map(Number);
  return `${y === new Date().getFullYear() ? '' : `${y}年`}${m}月${d}日`;
}
export function stamp(iso: string) {
  const d = new Date(iso);
  return `${day(isoDay(d))} ${d.getHours()}:${pad(d.getMinutes())}`;
}

export const byOrder = (a: Item, b: Item) =>
  ((a.data as { order?: number | null }).order ?? 1e9) - ((b.data as { order?: number | null }).order ?? 1e9) || a.createdAt.localeCompare(b.createdAt);

const RANK = { 高: 0, 中: 1, 低: 2 };
/** 期限切れ・期限が近い順、次に優先順位順 */
export function byUrgency(a: Item<'task'>, b: Item<'task'>) {
  const soon = daysFromNow(7);
  const urgent = (t: Item<'task'>) => (t.data.due && t.data.due <= soon ? 0 : 1);
  return urgent(a) - urgent(b) || RANK[a.data.priority] - RANK[b.data.priority]
    || (a.data.due || '9999').localeCompare(b.data.due || '9999') || byOrder(a, b);
}
