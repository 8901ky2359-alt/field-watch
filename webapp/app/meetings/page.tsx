'use client';

import { useState } from 'react';
import History from '@/components/History';
import { useForm } from '@/components/ItemForm';
import { Badge, Empty, Lines, PageHead, useCopy } from '@/components/ui';
import { day, today } from '@/lib/format';
import type { Meeting } from '@/lib/kinds';
import { useItems } from '@/lib/store';

const PARTS: [keyof Meeting, string][] = [['agenda', '議題'], ['decisions', '決定事項'], ['next', '次回までのタスク'], ['note', '更新内容・メモ']];

export default function Meetings() {
  const list = useItems('meeting').sort((a, b) => b.data.date.localeCompare(a.data.date) || b.createdAt.localeCompare(a.createdAt));
  const form = useForm();
  const copy = useCopy();
  const [tab, setTab] = useState(0);
  const text = (m: Meeting) => `【BLOCKY ${m.type}】${day(m.date)} ${m.title}\n${m.participants && `参加者：${m.participants}\n`}${PARTS.filter(([k]) => m[k]).map(([k, l]) => `\n■${l}\n${m[k].replace(/^- /gm, '・')}`).join('\n')}`;
  return (
    <>
      <PageHead title="議事録・更新履歴">{tab === 0 && <button className="btn-main" onClick={() => form.open({ kind: 'meeting', preset: { date: today() } })}>記録を追加</button>}</PageHead>
      <div className="mb-6 flex gap-6 border-b border-line">
        {['議事録', '更新履歴'].map((t, i) => <button key={t} aria-pressed={tab === i} onClick={() => setTab(i)} className={`-mb-px min-h-[46px] border-b-[3px] ${tab === i ? 'border-wood font-bold text-forest' : 'border-transparent text-ink-soft'}`}>{t}</button>)}
      </div>
      {tab === 1 ? <div className="panel"><History /></div> : !list.length ? <Empty>記録はまだありません。</Empty> : (
        <ol className="space-y-5">
          {list.map((m) => (
            <li key={m.id} className="panel">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-soft"><time dateTime={m.data.date}>{day(m.data.date)}</time><Badge>{m.data.type}</Badge>{m.data.participants && <span>{m.data.participants}</span>}</div>
              <h2 className="mt-1 text-lg font-bold">{m.data.title}</h2>
              <div className="mt-3 grid gap-x-10 gap-y-4 sm:grid-cols-2">{PARTS.filter(([k]) => m.data[k]).map(([k, l]) => <div key={k}><h3 className="text-sm font-bold text-forest">{l}</h3><Lines lines={m.data[k].split('\n')} /></div>)}</div>
              <div className="mt-2 flex justify-end gap-3"><button className="btn-text" onClick={() => copy(text(m.data))}>LINE用にコピー</button><button className="btn-text" onClick={() => form.open({ kind: 'meeting', item: m })}>編集</button></div>
            </li>
          ))}
        </ol>
      )}
      {form.node}
    </>
  );
}
