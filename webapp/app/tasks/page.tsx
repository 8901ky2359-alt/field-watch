'use client';

import { useEffect, useState } from 'react';
import { useForm } from '@/components/ItemForm';
import People from '@/components/People';
import TaskRow, { dueText } from '@/components/TaskRow';
import { AddButton, Chevron, Empty, LineButtons, PageHead, Segment } from '@/components/ui';
import { byUrgency, day, daysUntil, peopleOf, today } from '@/lib/format';
import { TASK_STATUSES, type Item } from '@/lib/kinds';
import { useItems, useToggleTask } from '@/lib/store';

const SPANS = ['遅れている', '1週間以内', '1か月以内', 'そのあと', '期限なし', '完了'] as const;
function spanOf({ data: d }: Item<'task'>): (typeof SPANS)[number] {
  if (d.status === '完了') return '完了';
  if (!d.due) return '期限なし';
  const n = daysUntil(d.due);
  return n < 0 ? '遅れている' : n <= 7 ? '1週間以内' : n <= 31 ? '1か月以内' : 'そのあと';
}
const ALL = '全員';

export default function Tasks() {
  const tasks = useItems('task');
  const goal = useItems('goal')[0]?.data;
  const form = useForm();
  const { toggle, busy } = useToggleTask();
  const [who, setWho] = useState(ALL);
  const [q, setQ] = useState('');
  const [state, setState] = useState('');
  const [span, setSpan] = useState('');
  const [cat, setCat] = useState('');
  useEffect(() => { const u = new URLSearchParams(location.search); if (u.get('who')) setWho(u.get('who')!); if (u.get('cat')) setCat(u.get('cat')!); }, []);

  const main = [goal?.partnerA, goal?.partnerB].filter((n): n is string => !!n);
  const others = [...new Set(tasks.flatMap((t) => peopleOf(t.data.assignee)))].filter((n) => !main.includes(n));
  const cats = [...new Set(tasks.map((t) => t.data.category).filter(Boolean))];
  const words = q.normalize('NFKC').toLowerCase().split(/\s+/).filter(Boolean);
  const list = tasks.filter((t) => {
    const d = t.data;
    if (who !== ALL && !peopleOf(d.assignee).includes(who)) return false;
    if (state && d.status !== state) return false;
    if (span && spanOf(t) !== span) return false;
    if (cat && d.category !== cat) return false;
    const hay = `${d.title} ${d.note} ${d.category} ${d.assignee}`.normalize('NFKC').toLowerCase();
    return words.every((w) => hay.includes(w));
  }).sort((a, b) => (a.data.due || '9999').localeCompare(b.data.due || '9999') || byUrgency(a, b));
  const duties = useItems('member').find((m) => who !== ALL && m.data.name.startsWith(who))?.data;
  const detail = !!(state || span || cat);
  const filtered = detail || !!q;
  const groups = SPANS.map((name) => ({ name, items: list.filter((t) => spanOf(t) === name) })).filter((g) => g.items.length);
  const done = list.filter((t) => t.data.status === '完了').length;

  const lineText = () => `【BLOCKY やること】${day(today())}\n${who === ALL ? '全員' : `${who}さん`}：${list.length}件中${done}件完了\n\n${groups.filter((g) => g.name !== '完了').map((g) => `■${g.name}\n${g.items.map(({ data: d }) => `・${d.title}（${d.assignee || '担当なし'}／${dueText(d.due)}）`).join('\n')}`).join('\n\n')}\n\n${location.origin}/tasks/`;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHead title="やること"><AddButton onClick={() => form.open({ kind: 'task', preset: { assignee: main.includes(who) ? who : '' } })}>追加</AddButton></PageHead>
      <Segment label="担当者" options={[ALL, ...[...main].reverse()]} value={who} onChange={setWho} />
      {who === ALL && !filtered && <div className="mt-4"><People next={0} /></div>}
      {who !== ALL && duties && <p className="mt-4 rounded-2xl bg-forest-pale px-4 py-3"><b className="text-forest">{duties.role}</b></p>}
      <input type="search" enterKeyHint="search" aria-label="検索" placeholder="検索" className="mt-3 block min-h-[44px] w-full rounded-xl border-0 bg-[#efeae3] px-4 text-base placeholder:text-ink-soft" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="mt-1 flex items-start justify-between">
        <details className="group grow">
          <summary className="flex min-h-[44px] cursor-pointer list-none items-center gap-1 px-1 text-[15px] text-forest-mid [&::-webkit-details-marker]:hidden">絞り込み{detail && '中'}<Chevron /></summary>
          <div className="mb-3 grid gap-3 rounded-2xl bg-card p-4 sm:grid-cols-2">
            {([['進み具合', state, setState, TASK_STATUSES], ['期限', span, setSpan, SPANS.slice(0, 5)], ['分野', cat, setCat, cats], ...(others.length ? [['ほかの担当者', main.includes(who) || who === ALL ? '' : who, (v: string) => setWho(v || ALL), others]] : [])] as [string, string, (v: string) => void, readonly string[]][]).map(([l, v, set, opts]) => <label key={l} className="text-sm text-ink-soft">{l}<select className="field mt-1" value={v} onChange={(e) => set(e.target.value)}><option value="">すべて</option>{opts.map((o) => <option key={o}>{o}</option>)}</select></label>)}
          </div>
        </details>
        {list.length > 0 && <LineButtons small text={lineText} />}
      </div>
      <p className="num mb-3 mt-1 px-1 text-[15px] text-ink-soft">{list.length}件中{done}件完了</p>
      {!groups.length && <Empty>{filtered || who !== ALL ? '当てはまるものはありません。' : 'まだありません。'}</Empty>}
      <div className="space-y-5">
        {groups.map((g) => (
          // 先の予定と完了はたたむ。絞り込んだときは全部見せる
          <details key={`${g.name}-${filtered}`} open={filtered || (g.name !== 'そのあと' && g.name !== '完了')} className="group">
            <summary className="mb-1 flex min-h-[44px] cursor-pointer list-none items-center gap-2 px-1 [&::-webkit-details-marker]:hidden"><h2 className={`text-xl font-bold ${g.name === '遅れている' ? 'text-alert' : ''}`}>{g.name}</h2><span className="num mr-auto text-[15px] text-ink-soft">{g.items.length}</span><Chevron /></summary>
            <ul className="group-list">{g.items.map((t) => <TaskRow key={t.id} task={t} busy={busy === t.id} onToggle={() => toggle(t)} onOpen={() => form.open({ kind: 'task', item: t })} />)}</ul>
          </details>
        ))}
      </div>
      {form.node}
    </div>
  );
}
