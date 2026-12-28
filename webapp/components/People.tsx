'use client';

import Link from 'next/link';
import { peopleOf } from '@/lib/format';
import { photoUrl } from '@/lib/image';
import type { Item } from '@/lib/kinds';
import { useItems } from '@/lib/store';
import { dueText } from './TaskRow';
import { Bar, Ring } from './ui';

export const byDue = (a: Item<'task'>, b: Item<'task'>) => (a.data.due || '9999').localeCompare(b.data.due || '9999') || (a.data.order ?? 1e9) - (b.data.order ?? 1e9);

/** ふたりの役割と、いまやること */
export default function People({ next = 3 }: { next?: number }) {
  const tasks = useItems('task');
  const goal = useItems('goal')[0]?.data;
  const members = useItems('member');
  const names = [goal?.partnerB, goal?.partnerA].filter((n): n is string => !!n);
  if (!next) return (
    <div className="grid grid-cols-2 gap-3">
      {names.map((name) => {
        const role = members.find((m) => m.data.name.startsWith(name))?.data.role;
        const mine = tasks.filter((t) => peopleOf(t.data.assignee).includes(name)), done = mine.filter((t) => t.data.status === '完了').length;
        return <div key={name} className="rounded-2xl bg-card p-3.5"><p className="flex items-baseline justify-between"><b className="text-[17px]">{name}</b><span className="num text-sm text-ink-soft">{done} / {mine.length}件</span></p><p className="mb-2 min-h-[2.5em] text-[13px] leading-snug text-wood-dark">{role}</p><Bar value={mine.length ? (done / mine.length) * 100 : 0} label={`${name}の進み具合`} /></div>;
      })}
    </div>
  );
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {names.map((name) => {
        const me = members.find((m) => m.data.name.startsWith(name))?.data;
        const mine = tasks.filter((t) => peopleOf(t.data.assignee).includes(name));
        const done = mine.filter((t) => t.data.status === '完了').length;
        const open = mine.filter((t) => t.data.status !== '完了').sort(byDue);
        return (
          <section key={name} aria-label={`${name}さんのやること`} className="flex flex-col rounded-3xl bg-card p-5">
            <div className="flex items-center gap-4">
              <Ring value={mine.length ? (done / mine.length) * 100 : 0} size={76} label={`${name}の進み具合`}>
                {me?.photos?.[0] ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={photoUrl(me.photos[0])} alt="" className="h-[56px] w-[56px] rounded-full object-cover" /> : <span aria-hidden="true" className="flex h-[56px] w-[56px] items-center justify-center rounded-full bg-forest-pale text-xl font-bold text-forest">{name[0]}</span>}
              </Ring>
              <div className="min-w-0"><h3 className="text-[22px] font-bold">{name}</h3>{me?.role && <p className="text-[15px] leading-snug text-wood-dark">{me.role}</p>}<p className="num text-sm text-ink-soft">{mine.length}件中{done}件完了</p></div>
            </div>
            {next > 0 && <ol className="mt-4 space-y-3">{open.slice(0, next).map((t, i) => <li key={t.id} className="flex gap-3"><span className="num flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-forest text-sm font-bold text-white">{i + 1}</span><span className="min-w-0"><span className="block font-medium leading-snug">{t.data.title}</span><span className="text-sm text-ink-soft">{dueText(t.data.due)}</span></span></li>)}{!open.length && <li className="text-ink-soft">すべて終わりました。</li>}</ol>}
            <div className="mt-auto pt-4"><Link href={`/tasks/?who=${encodeURIComponent(name)}`} className="btn w-full">{name}のやることを全部見る</Link></div>
          </section>
        );
      })}
    </div>
  );
}
