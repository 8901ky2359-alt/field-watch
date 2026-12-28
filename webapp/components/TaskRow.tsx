import { day, daysUntil } from '@/lib/format';
import type { Item } from '@/lib/kinds';
import { photoUrl } from '@/lib/image';
import { artFor, Thumb } from './Art';
import { Badge } from './ui';

export function dueText(due: string) {
  if (!due) return '期限なし';
  const n = daysUntil(due);
  return n < 0 ? `${-n}日すぎています` : n === 0 ? '今日まで' : n === 1 ? '明日まで' : n <= 14 ? `あと${n}日` : `${day(due)}まで`;
}

/** リマインダーのように、丸を押すと完了になる1行 */
export default function TaskRow({ task, busy, onToggle, onOpen, hideWho, plain }: { task: Item<'task'>; busy: boolean; onToggle(): void; onOpen(): void; hideWho?: boolean; /** 絵を出さない（せまい場所用） */ plain?: boolean }) {
  const d = task.data, fin = d.status === '完了', n = d.due ? daysUntil(d.due) : 99;
  return (
    <li className="flex">
      <label className="relative flex w-14 shrink-0 cursor-pointer items-center justify-center">
        <input type="checkbox" className="peer sr-only" checked={fin} disabled={busy} onChange={onToggle} aria-label={`${d.title}を完了にする`} />
        <span aria-hidden="true" className={`flex h-7 w-7 items-center justify-center rounded-full border-2 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-wood ${fin ? 'border-forest-mid bg-forest-mid' : 'border-[#b9aa98]'} ${busy ? 'opacity-40' : ''}`}>{fin && <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="#fff" strokeWidth="3"><path d="M4 10l4 4 8-9" /></svg>}</span>
      </label>
      <button className="flex min-h-[64px] min-w-0 grow items-center gap-3 py-3 pr-4 text-left hover:bg-forest-pale" onClick={onOpen}>
        <span className="min-w-0 grow">
          <span className={`block text-[17px] leading-snug ${fin ? 'text-ink-soft line-through' : 'font-medium'}`}>{d.title}</span>
          <span className="mt-0.5 block text-[15px] text-ink-soft">{!hideWho && `${d.assignee || '担当なし'}　`}{!fin && <span className={n < 0 ? 'font-semibold text-alert' : n <= 7 ? 'font-semibold text-wood-dark' : ''}>{dueText(d.due)}</span>}</span>
        </span>
        {(d.status === '進行中' || d.status === '確認待ち') && <Badge>{d.status}</Badge>}
        {d.photos?.length ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={photoUrl(d.photos[0])} alt="" loading="lazy" className="h-[52px] w-[52px] shrink-0 rounded-xl object-cover" /> : !plain && <Thumb name={artFor(d.title)} className={`h-[52px] w-[52px] rounded-xl ${fin ? 'opacity-50' : ''}`} />}
      </button>
    </li>
  );
}
