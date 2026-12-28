'use client';

import { useState } from 'react';
import { useForm } from '@/components/ItemForm';
import { artFor, Thumb } from '@/components/Art';
import { AddButton, Badge, Empty, LineButtons, Lines, More, PageHead } from '@/components/ui';
import { day, today } from '@/lib/format';
import { DECISION_STATUSES } from '@/lib/kinds';
import { useItems } from '@/lib/store';

export default function Decisions() {
  const all = useItems('decision');
  const form = useForm();
  const [tab, setTab] = useState('');
  const list = all.filter((d) => !tab || d.data.status === tab);
  return (
    <>
      <PageHead title="決めること" art="contract"><LineButtons text={() => `【BLOCKY 決めること】${day(today())}\n${all.filter((d) => d.data.status !== '決定済み').map(({ data: d }) => `□ ${d.title}（${[d.assignee || '担当未定', d.due && `${day(d.due)}まで`].filter(Boolean).join('／')}）`).join('\n')}\n\n${location.href}`} /><AddButton onClick={() => form.open({ kind: 'decision' })}>議題を追加</AddButton></PageHead>
      <div className="chips mb-4" role="group" aria-label="状態で絞り込み">
        {['', ...DECISION_STATUSES].map((s) => <button key={s} aria-pressed={tab === s} className={tab === s ? 'btn-main px-4' : 'btn'} onClick={() => setTab(s)}>{s || 'すべて'} {all.filter((d) => !s || d.data.status === s).length}</button>)}
      </div>
      {!list.length && <Empty>該当する議題はありません。</Empty>}
      <ul className="grid gap-3 lg:grid-cols-2 lg:gap-4">
        {list.map((d) => (
          <li key={d.id} className="panel flex flex-col">
            <div className="flex items-center gap-3"><Thumb name={artFor(d.data.title, 'contract')} className="h-14 w-14 rounded-xl" />
              <div className="min-w-0 grow"><h2 className="text-[17px] font-bold leading-snug">{d.data.title}</h2><p className={`mt-0.5 text-[15px] ${d.data.due && d.data.due < today() && d.data.status !== '決定済み' ? 'text-alert' : 'text-ink-soft'}`}>{d.data.assignee || '担当未定'}　{d.data.due ? `${day(d.data.due)}まで` : '期限未定'}</p></div><Badge>{d.data.status}</Badge></div>
            {d.data.result && <div className="mt-3 rounded bg-forest-pale px-4 py-3"><h3 className="text-sm font-bold text-forest">決定内容</h3><Lines lines={d.data.result.split('\n')} /></div>}
            <div className="relative mt-1">{d.data.detail ? <More><Lines lines={d.data.detail.split('\n')} /></More> : <div className="h-11" />}<button className="btn-text absolute right-0 top-0" onClick={() => form.open({ kind: 'decision', item: d })}>編集・履歴</button></div>
          </li>
        ))}
      </ul>
      {form.node}
    </>
  );
}
