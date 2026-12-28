'use client';

import { useState } from 'react';
import { useForm } from '@/components/ItemForm';
import { AddButton, Badge, Bar, Chevron, Empty, LineButtons, PageHead } from '@/components/ui';
import { byUrgency, day, daysFromNow, stamp, today } from '@/lib/format';
import { TASK_STATUSES, type Item } from '@/lib/kinds';
import { useItems, useToggleTask } from '@/lib/store';

const DUE = ['すべて', '期限切れ', '7日以内', '30日以内', '期限なし'];
const NONE = '（担当未定）';
/** 「A・B」は両方の担当として扱う */
const peopleOf = (assignee: string) => { const names = assignee.split(/[・、,，／/]/).map((s) => s.trim()).filter(Boolean); return names.length ? names : [NONE]; };

export default function Tasks() {
  const tasks = useItems('task');
  const form = useForm();
  const [q, setQ] = useState('');
  const [who, setWho] = useState('');
  const [state, setState] = useState('');
  const [due, setDue] = useState(DUE[0]);
  const [by, setBy] = useState<'期限順' | '分野別'>('期限順');
  const { toggle, busy } = useToggleTask();

  const people = [...new Set(tasks.flatMap((t) => peopleOf(t.data.assignee)))].sort();
  const words = q.normalize('NFKC').toLowerCase().split(/\s+/).filter(Boolean);
  const list = tasks.filter(({ data: d }) => {
    if (who && !peopleOf(d.assignee).includes(who)) return false;
    if (state === '未完了' ? d.status === '完了' : state && d.status !== state) return false;
    if (due === '期限なし' && d.due) return false;
    if (due === '期限切れ' && !(d.due && d.due < today() && d.status !== '完了')) return false;
    if (due === '7日以内' && !(d.due && d.due >= today() && d.due <= daysFromNow(7))) return false;
    if (due === '30日以内' && !(d.due && d.due >= today() && d.due <= daysFromNow(30))) return false;
    const hay = `${d.title} ${d.note} ${d.category} ${d.assignee}`.normalize('NFKC').toLowerCase();
    return words.every((w) => hay.includes(w));
  });
  const done = list.filter((t) => t.data.status === '完了').length;
  const rate = list.length ? Math.round((done / list.length) * 100) : 0;
  const filtered = !!(q || who || state || due !== DUE[0]);
  const span = ({ data: d }: Item<'task'>) => (d.status === '完了' ? '完了' : !d.due ? '期限なし' : d.due < today() ? '期限切れ' : d.due <= daysFromNow(7) ? '7日以内' : d.due <= daysFromNow(30) ? '30日以内' : 'それより先');
  const keyOf = (t: Item<'task'>) => (by === '期限順' ? span(t) : t.data.category || 'その他');
  const names = by === '期限順' ? ['期限切れ', '7日以内', '30日以内', '期限なし', 'それより先', '完了'] : [...new Set(tasks.map(keyOf))];
  const sorted = [...list].sort((a, b) => Number(a.data.status === '完了') - Number(b.data.status === '完了') || (by === '期限順' ? (a.data.due || '9999').localeCompare(b.data.due || '9999') : 0) || byUrgency(a, b));
  const groups = names.map((name) => ({ name, items: sorted.filter((t) => keyOf(t) === name) })).filter((g) => g.items.length);
  // 先の予定と完了は、たたんでおく。絞り込んだときは全部見せる
  const isOpen = (name: string) => filtered || by === '分野別' || (name !== 'それより先' && name !== '完了');

  function lineText() {
    const head = `【BLOCKY やること】${day(today())}\n${[who, state, due !== DUE[0] && due, q && `「${q}」`].filter(Boolean).join('・') || '全体'}：${list.length}件中${done}件完了（${rate}%）`;
    const body = groups.map((g) => `■${g.name}\n${g.items.map(({ data: d }) => `${d.status === '完了' ? '✅' : '・'}${d.title}${d.status === '完了' ? '' : `（${[d.assignee || '担当未定', d.status, d.due && `${day(d.due)}まで`].filter(Boolean).join('／')}）`}`).join('\n')}`).join('\n\n');
    return `${head}\n\n${body}\n\n${location.href}`;
  }

  return (
    <>
      <PageHead title="やること">
        {list.length > 0 && <LineButtons text={lineText} />}
        <AddButton onClick={() => form.open({ kind: 'task' })}>やることを追加</AddButton>
      </PageHead>
      <p className="num mb-1 flex justify-between text-sm"><span>{list.length}件中{done}件完了</span><span className="font-bold">{rate}%</span></p>
      <Bar value={rate} label="表示中の完了率" />
      <div className="chips mt-4" role="group" aria-label="担当者で絞り込み">
        {['', ...people].map((n) => <button key={n} aria-pressed={who === n} className={who === n ? 'btn-main px-4' : 'btn'} onClick={() => setWho(n)}>{n || '全員'}</button>)}
      </div>
      <details className="group mt-3 rounded-md border border-line bg-white">
        <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between px-4 text-sm font-medium text-forest [&::-webkit-details-marker]:hidden"><span>検索・絞り込み{(q || state || due !== DUE[0]) && <span className="ml-2 text-wood-dark">使用中</span>}</span><Chevron /></summary>
        <div className="grid grid-cols-2 gap-3 border-t border-line p-4 lg:grid-cols-3">
          <label className="col-span-2 text-sm lg:col-span-1">検索<input type="search" enterKeyHint="search" className="field mt-1" placeholder="名前・メモなど" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          <label className="text-sm">状態<select className="field mt-1" value={state} onChange={(e) => setState(e.target.value)}><option value="">すべて</option><option>未完了</option>{TASK_STATUSES.map((p) => <option key={p}>{p}</option>)}</select></label>
          <label className="text-sm">期限<select className="field mt-1" value={due} onChange={(e) => setDue(e.target.value)}>{DUE.map((p) => <option key={p}>{p}</option>)}</select></label>
        </div>
      </details>
      <div className="mb-4 mt-3 grid grid-cols-2 rounded-md border border-line bg-white p-1 sm:max-w-xs" role="group" aria-label="並べ方">
        {(['期限順', '分野別'] as const).map((n) => <button key={n} aria-pressed={by === n} onClick={() => setBy(n)} className={`min-h-[44px] rounded text-sm ${by === n ? 'bg-forest-pale font-bold text-forest' : 'text-ink-soft'}`}>{n}</button>)}
      </div>
      {!groups.length && <Empty>{filtered ? '条件に合うやることはありません。' : 'やることはまだありません。'}{filtered && <button className="btn-text ml-2" onClick={() => { setQ(''); setWho(''); setState(''); setDue(DUE[0]); }}>条件を消す</button>}</Empty>}
      <div className="space-y-4">
        {groups.map((g) => (
          <details key={`${by}-${g.name}-${filtered}`} open={isOpen(g.name)} className="group">
            <summary className="flex min-h-[44px] cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden"><h2 className={`font-bold ${g.name === '期限切れ' ? 'text-alert' : ''}`}>{g.name}</h2><span className="num mr-auto text-sm text-ink-soft">{by === '期限順' ? `${g.items.length}件` : `${g.items.filter((t) => t.data.status === '完了').length} / ${g.items.length}`}</span><Chevron /></summary>
            <ul className="divide-y divide-line rounded-md border border-line bg-white">
              {g.items.map((t) => {
                const d = t.data, fin = d.status === '完了', late = !fin && !!d.due && d.due < today();
                return (
                  <li key={t.id} className="flex">
                    <label className="flex w-12 shrink-0 cursor-pointer justify-center pt-4"><input type="checkbox" className="h-5 w-5 accent-forest" checked={fin} disabled={busy === t.id} onChange={() => toggle(t)} aria-label={`${d.title}を完了にする`} /></label>
                    <button className="min-w-0 grow py-3 pr-4 text-left hover:bg-paper" onClick={() => form.open({ kind: 'task', item: t })}>
                      <span className={`block font-medium ${fin ? 'text-ink-soft line-through' : ''}`}>{d.title}</span>
                      <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-soft">
                        <Badge>{d.status}</Badge>{!fin && d.priority === '高' && <span className="font-medium text-wood-dark">優先</span>}<span>{d.assignee || '担当未定'}</span>
                        <span className={late ? 'font-bold text-alert' : ''}>{d.due ? `${day(d.due)}まで${late ? '（期限切れ）' : ''}` : '期限未定'}</span>
                        <span className="num text-xs max-lg:hidden">更新 {stamp(t.updatedAt)}</span>
                      </span>
                      {d.note && <span className="mt-1 line-clamp-2 whitespace-pre-wrap break-words text-sm text-ink-soft">{d.note}</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          </details>
        ))}
      </div>
      {form.node}
    </>
  );
}
