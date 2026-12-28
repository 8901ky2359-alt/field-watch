'use client';

import { useState } from 'react';
import { useForm } from '@/components/ItemForm';
import { Badge, Bar, Empty, PageHead, useCopy } from '@/components/ui';
import { byUrgency, day, daysFromNow, stamp, today } from '@/lib/format';
import { TASK_STATUSES, type Item } from '@/lib/kinds';
import { useItems, useStore } from '@/lib/store';

const DUE = ['すべて', '期限切れ', '7日以内', '30日以内', '期限なし'];
const NONE = '（担当未定）';
/** 「A・B」は両方の担当として扱う */
const peopleOf = (assignee: string) => { const names = assignee.split(/[・、,，／/]/).map((s) => s.trim()).filter(Boolean); return names.length ? names : [NONE]; };

export default function Tasks() {
  const tasks = useItems('task');
  const store = useStore();
  const form = useForm();
  const copy = useCopy();
  const [q, setQ] = useState('');
  const [who, setWho] = useState('');
  const [state, setState] = useState('');
  const [due, setDue] = useState(DUE[0]);
  const [busy, setBusy] = useState('');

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
  const groups = [...new Set(tasks.map((t) => t.data.category || 'その他'))]
    .map((name) => ({ name, items: list.filter((t) => (t.data.category || 'その他') === name).sort((a, b) => Number(a.data.status === '完了') - Number(b.data.status === '完了') || byUrgency(a, b)) }))
    .filter((g) => g.items.length);

  async function toggle(t: Item<'task'>) {
    if (!store.ensureEditor() || busy) return;
    setBusy(t.id);
    const status = t.data.status === '完了' ? '未着手' : '完了';
    try { await store.update(t, { ...t.data, status }); store.notify(status === '完了' ? '完了にしました' : '未着手に戻しました'); } catch (e) { store.notify((e as Error).message); }
    setBusy('');
  }
  function lineText() {
    const head = `【BLOCKY タスク】${day(today())}\n${[who, state, due !== DUE[0] && due, q && `「${q}」`].filter(Boolean).join('・') || '全体'}：${list.length}件中${done}件完了（${rate}%）`;
    const body = groups.map((g) => `■${g.name}\n${g.items.map(({ data: d }) => `${d.status === '完了' ? '✅' : '・'}${d.title}${d.status === '完了' ? '' : `（${[d.assignee || '担当未定', d.status, d.due && `${day(d.due)}まで`].filter(Boolean).join('／')}）`}`).join('\n')}`).join('\n\n');
    return `${head}\n\n${body}\n\n${location.href}`;
  }

  return (
    <>
      <PageHead title="タスク">
        <button className="btn" disabled={!list.length} onClick={() => copy(lineText())}>LINE用にコピー</button>
        <button className="btn-main" onClick={() => form.open({ kind: 'task' })}>タスクを追加</button>
      </PageHead>
      <div className="panel mb-6">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <label className="col-span-2 text-sm lg:col-span-1">検索<input type="search" className="field mt-1" placeholder="タスク名・メモなど" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          <label className="text-sm">担当者<select className="field mt-1" value={who} onChange={(e) => setWho(e.target.value)}><option value="">すべて</option>{people.map((p) => <option key={p}>{p}</option>)}</select></label>
          <label className="text-sm">状態<select className="field mt-1" value={state} onChange={(e) => setState(e.target.value)}><option value="">すべて</option><option>未完了</option>{TASK_STATUSES.map((p) => <option key={p}>{p}</option>)}</select></label>
          <label className="col-span-2 text-sm lg:col-span-1">期限<select className="field mt-1" value={due} onChange={(e) => setDue(e.target.value)}>{DUE.map((p) => <option key={p}>{p}</option>)}</select></label>
        </div>
        <div className="mt-5">
          <p className="num mb-1 flex justify-between text-sm"><span>{list.length}件中{done}件完了</span><span className="font-bold">{rate}%</span></p>
          <Bar value={rate} label="表示中のタスクの完了率" />
        </div>
      </div>
      {!groups.length && <Empty>{filtered ? '条件に合うタスクはありません。' : 'タスクはまだありません。'}{filtered && <button className="btn-text ml-2" onClick={() => { setQ(''); setWho(''); setState(''); setDue(DUE[0]); }}>条件を消す</button>}</Empty>}
      <div className="space-y-8">
        {groups.map((g) => (
          <section key={g.name}>
            <h2 className="mb-2 flex items-baseline gap-3 font-bold">{g.name}<span className="num text-sm font-normal text-ink-soft">{g.items.filter((t) => t.data.status === '完了').length} / {g.items.length}</span></h2>
            <ul className="divide-y divide-line rounded-md border border-line bg-white">
              {g.items.map((t) => {
                const d = t.data, fin = d.status === '完了', late = !fin && !!d.due && d.due < today();
                return (
                  <li key={t.id} className="flex">
                    <label className="flex w-12 shrink-0 cursor-pointer justify-center pt-4"><input type="checkbox" className="h-5 w-5 accent-forest" checked={fin} disabled={busy === t.id} onChange={() => toggle(t)} aria-label={`${d.title}を完了にする`} /></label>
                    <button className="min-w-0 grow py-3 pr-4 text-left hover:bg-paper" onClick={() => form.open({ kind: 'task', item: t })}>
                      <span className={`block font-medium ${fin ? 'text-ink-soft line-through' : ''}`}>{d.title}</span>
                      <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-soft">
                        <Badge>{d.status}</Badge>{!fin && <span>優先度 {d.priority}</span>}<span>{d.assignee || '担当未定'}</span>
                        <span className={late ? 'font-bold text-alert' : ''}>{d.due ? `${day(d.due)}まで${late ? '（期限切れ）' : ''}` : '期限未定'}</span>
                        <span className="num text-xs">更新 {stamp(t.updatedAt)}</span>
                      </span>
                      {d.note && <span className="mt-1 block whitespace-pre-wrap break-words text-sm text-ink-soft">{d.note}</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
      {form.node}
    </>
  );
}
